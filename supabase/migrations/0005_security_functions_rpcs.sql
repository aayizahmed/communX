-- ============================================================================
-- communX — Migration 0005: SECURITY DEFINER Helpers & Audited Transactional RPCs
-- Every SECURITY DEFINER function pins SET search_path = '' and uses fully
-- schema-qualified references.
-- ============================================================================

-- ---------- 1. Role & Membership Helper Functions ----------

CREATE OR REPLACE FUNCTION public.has_role(p_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role_id = p_role
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role_id = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_above()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.has_any_role(ARRAY['super_admin', 'admin']);
$$;

CREATE OR REPLACE FUNCTION public.is_verified_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m
    WHERE m.profile_id = auth.uid()
      AND m.verification_status = 'verified'
      AND m.membership_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_department_head_of(p_department_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_department_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role_id = 'department_head'
      AND ur.department_id = p_department_id
  );
$$;

REVOKE ALL ON FUNCTION public.has_role(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_any_role(text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_admin_or_above() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_verified_member() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_department_head_of(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.has_role(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_any_role(text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_or_above() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_verified_member() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_department_head_of(uuid) TO authenticated;

-- ---------- 2. Sanitized Member Directory RPC (Zero Email / Phone Leak) ----------

CREATE OR REPLACE FUNCTION public.get_directory_profiles(
  p_search text DEFAULT NULL,
  p_department_id uuid DEFAULT NULL,
  p_batch_year smallint DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  full_name text,
  initials text,
  batch_year smallint,
  department_id uuid,
  department_name text,
  profession text,
  organisation text,
  location text,
  bio text,
  avatar_path text,
  avatar_preset text,
  profile_theme text,
  skills text[]
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q text;
BEGIN
  -- Strictly gated: only verified active members or admins/membership managers
  IF NOT (
    public.is_verified_member()
    OR public.has_any_role(ARRAY['super_admin', 'admin', 'membership_manager'])
  ) THEN
    RAISE EXCEPTION 'Directory access requires verified membership.'
      USING ERRCODE = '42501';
  END IF;

  v_q := NULLIF(trim(COALESCE(p_search, '')), '');

  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    p.initials,
    p.batch_year,
    p.department_id,
    d.name AS department_name,
    p.profession,
    p.organisation,
    p.location,
    p.bio,
    p.avatar_path,
    p.avatar_preset,
    p.profile_theme,
    COALESCE(
      ARRAY(
        SELECT ps.skill
        FROM public.profile_skills ps
        WHERE ps.profile_id = p.id
        ORDER BY lower(ps.skill)
      ),
      ARRAY[]::text[]
    ) AS skills
  FROM public.profiles p
  INNER JOIN public.memberships m
    ON m.profile_id = p.id
    AND m.verification_status = 'verified'
    AND m.membership_status = 'active'
  INNER JOIN public.user_preferences up
    ON up.profile_id = p.id
    AND up.directory_visible = true
  LEFT JOIN public.departments d
    ON d.id = p.department_id
  WHERE (p_department_id IS NULL OR p.department_id = p_department_id)
    AND (p_batch_year IS NULL OR p.batch_year = p_batch_year)
    AND (
      v_q IS NULL
      OR p.full_name ILIKE '%' || v_q || '%'
      OR COALESCE(p.profession, '') ILIKE '%' || v_q || '%'
      OR EXISTS (
        SELECT 1
        FROM public.profile_skills ps2
        WHERE ps2.profile_id = p.id
          AND ps2.skill ILIKE '%' || v_q || '%'
      )
    )
  ORDER BY lower(p.full_name) ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_directory_profiles(text, uuid, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_directory_profiles(text, uuid, smallint) TO authenticated;

-- ---------- 3. Submit Verification Request (Resubmission After Rejection) ----------

CREATE OR REPLACE FUNCTION public.submit_verification_request(
  p_school_reference text DEFAULT NULL,
  p_batch_year_claimed smallint DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_status text;
  v_request_id uuid;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT m.verification_status INTO v_status
  FROM public.memberships m
  WHERE m.profile_id = v_uid;

  IF v_status = 'verified' THEN
    RAISE EXCEPTION 'Membership is already verified.';
  END IF;

  INSERT INTO public.verification_requests (
    profile_id, school_reference, batch_year_claimed, status
  )
  VALUES (
    v_uid,
    NULLIF(left(trim(COALESCE(p_school_reference, '')), 500), ''),
    p_batch_year_claimed,
    'pending'
  )
  RETURNING id INTO v_request_id;

  UPDATE public.memberships
  SET verification_status = 'pending',
      rejection_reason = NULL
  WHERE profile_id = v_uid;

  INSERT INTO public.audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_uid,
    'verification.submitted',
    'verification_requests',
    v_request_id,
    jsonb_build_object('batch_year_claimed', p_batch_year_claimed)
  );

  RETURN v_request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_verification_request(text, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_verification_request(text, smallint) TO authenticated;

-- ---------- 4. Review Verification Request (Atomic & Audited) ----------

CREATE OR REPLACE FUNCTION public.review_verification_request(
  p_request_id uuid,
  p_decision text,
  p_review_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
  v_profile_id uuid;
  v_request_status text;
  v_email_confirmed_at timestamptz;
  v_member_code text;
  v_clean_note text;
BEGIN
  v_actor := auth.uid();
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF NOT public.has_any_role(ARRAY['super_admin', 'admin', 'membership_manager']) THEN
    RAISE EXCEPTION 'Not authorized to review membership verification requests.'
      USING ERRCODE = '42501';
  END IF;

  IF p_decision NOT IN ('approved', 'in_review', 'rejected') THEN
    RAISE EXCEPTION 'Invalid decision. Must be approved, in_review, or rejected.';
  END IF;

  -- Lock the verification request row for the duration of this transaction
  SELECT vr.profile_id, vr.status
    INTO v_profile_id, v_request_status
  FROM public.verification_requests vr
  WHERE vr.id = p_request_id
  FOR UPDATE;

  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Verification request not found.';
  END IF;

  -- Strictly forbid self-approval
  IF v_profile_id = v_actor THEN
    RAISE EXCEPTION 'You cannot review or approve your own membership request.'
      USING ERRCODE = '42501';
  END IF;

  IF v_request_status = 'approved' THEN
    RAISE EXCEPTION 'This verification request has already been approved.';
  END IF;

  -- Verify applicant exists in auth.users and check email confirmation state
  SELECT u.email_confirmed_at
    INTO v_email_confirmed_at
  FROM auth.users u
  WHERE u.id = v_profile_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Applicant account does not exist in auth.users.';
  END IF;

  -- Email confirmation MUST precede membership approval (kept as separate statuses)
  IF p_decision = 'approved' AND v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Applicant email must be confirmed before membership can be approved.'
      USING ERRCODE = '22023';
  END IF;

  v_clean_note := NULLIF(left(trim(COALESCE(p_review_note, '')), 600), '');

  -- Single atomic transaction: any exception rolls back all statements below
  UPDATE public.verification_requests
  SET status = p_decision,
      reviewer_id = v_actor,
      review_note = v_clean_note,
      reviewed_at = now()
  WHERE id = p_request_id;

  IF p_decision = 'approved' THEN
    SELECT m.member_code INTO v_member_code
    FROM public.memberships m
    WHERE m.profile_id = v_profile_id
    FOR UPDATE;

    IF v_member_code IS NULL THEN
      v_member_code := public.next_member_code();
    END IF;

    UPDATE public.memberships
    SET verification_status = 'verified',
        membership_status = 'active',
        member_code = v_member_code,
        verified_by = v_actor,
        verified_at = now(),
        rejection_reason = NULL
    WHERE profile_id = v_profile_id;

    INSERT INTO public.user_roles (user_id, role_id, assigned_by)
    VALUES (v_profile_id, 'verified_alumni', v_actor)
    ON CONFLICT (user_id, role_id) DO NOTHING;

    INSERT INTO public.notifications (recipient_id, type, title, message, link_path)
    VALUES (
      v_profile_id,
      'verification',
      'Membership approved',
      'Your communX membership has been verified. Your member code is ' || v_member_code || '.',
      '/dashboard/membership'
    );

  ELSIF p_decision = 'in_review' THEN
    UPDATE public.memberships
    SET verification_status = 'in_review'
    WHERE profile_id = v_profile_id;

    INSERT INTO public.notifications (recipient_id, type, title, message, link_path)
    VALUES (
      v_profile_id,
      'verification',
      'Verification under review',
      COALESCE(v_clean_note, 'Your membership verification request is currently being reviewed.'),
      '/dashboard/membership'
    );

  ELSE
    UPDATE public.memberships
    SET verification_status = 'rejected',
        rejection_reason = v_clean_note
    WHERE profile_id = v_profile_id;

    INSERT INTO public.notifications (recipient_id, type, title, message, link_path)
    VALUES (
      v_profile_id,
      'verification',
      'Verification update required',
      COALESCE(v_clean_note, 'Your membership request could not be approved at this time. You may resubmit from My Membership.'),
      '/dashboard/membership'
    );
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_actor,
    'membership.' || p_decision,
    'verification_requests',
    p_request_id,
    jsonb_build_object(
      'profile_id', v_profile_id,
      'note_present', v_clean_note IS NOT NULL,
      'email_confirmed', v_email_confirmed_at IS NOT NULL
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.review_verification_request(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_verification_request(uuid, text, text) TO authenticated;

-- ---------- 5. Role Assignment & Revocation RPCs (Transaction-Safe Locking) ----------

CREATE OR REPLACE FUNCTION public.assign_user_role(
  p_target_user_id uuid,
  p_role_id text,
  p_department_id uuid DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
  v_is_super boolean;
  v_is_admin boolean;
BEGIN
  v_actor := auth.uid();
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  -- Serialize all privileged role mutations across concurrent transactions
  PERFORM pg_advisory_xact_lock(hashtextextended('communx_super_admin_lock', 0));

  v_is_super := public.has_role('super_admin');
  v_is_admin := public.has_role('admin');

  -- Strictly: only super_admin can assign super_admin or admin
  IF p_role_id IN ('super_admin', 'admin') THEN
    IF NOT v_is_super THEN
      RAISE EXCEPTION 'Only Super Admin can assign admin or super_admin roles.'
        USING ERRCODE = '42501';
    END IF;
  ELSIF NOT (v_is_super OR v_is_admin) THEN
    RAISE EXCEPTION 'Not authorized to assign roles.'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_target_user_id) THEN
    RAISE EXCEPTION 'Target profile not found.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.roles r WHERE r.id = p_role_id) THEN
    RAISE EXCEPTION 'Unknown role: %', p_role_id;
  END IF;

  IF p_department_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.departments d WHERE d.id = p_department_id
  ) THEN
    RAISE EXCEPTION 'Referenced department not found.';
  END IF;

  INSERT INTO public.user_roles (user_id, role_id, department_id, assigned_by)
  VALUES (p_target_user_id, p_role_id, p_department_id, v_actor)
  ON CONFLICT (user_id, role_id)
  DO UPDATE SET
    department_id = EXCLUDED.department_id,
    assigned_by = EXCLUDED.assigned_by,
    assigned_at = now();

  INSERT INTO public.notifications (recipient_id, type, title, message, link_path)
  VALUES (
    p_target_user_id,
    'role',
    'Role assignment updated',
    'Your communX account has been granted the role: ' || p_role_id || '.',
    '/dashboard'
  );

  INSERT INTO public.audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_actor,
    'role.assigned',
    'user_roles',
    p_target_user_id,
    jsonb_build_object('role_id', p_role_id, 'department_id', p_department_id)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_user_role(
  p_target_user_id uuid,
  p_role_id text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
  v_super_count int;
  v_deleted int;
BEGIN
  v_actor := auth.uid();
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  -- Serialize concurrent Super Admin/Admin revocations to prevent last-admin race
  PERFORM pg_advisory_xact_lock(hashtextextended('communx_super_admin_lock', 0));

  IF p_role_id IN ('super_admin', 'admin') THEN
    IF NOT public.has_role('super_admin') THEN
      RAISE EXCEPTION 'Only Super Admin can revoke admin or super_admin roles.'
        USING ERRCODE = '42501';
    END IF;
  ELSIF NOT public.is_admin_or_above() THEN
    RAISE EXCEPTION 'Not authorized to revoke roles.'
      USING ERRCODE = '42501';
  END IF;

  IF p_role_id = 'alumni_member' THEN
    RAISE EXCEPTION 'The base alumni_member role cannot be revoked.';
  END IF;

  -- Prevent accidental lockout of the final Super Admin (protected under advisory lock)
  IF p_role_id = 'super_admin' THEN
    SELECT count(*) INTO v_super_count
    FROM public.user_roles ur
    WHERE ur.role_id = 'super_admin';

    IF v_super_count <= 1 THEN
      RAISE EXCEPTION 'Cannot revoke the last remaining super_admin account.';
    END IF;
  END IF;

  DELETE FROM public.user_roles
  WHERE user_id = p_target_user_id
    AND role_id = p_role_id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  IF v_deleted = 0 THEN
    RAISE EXCEPTION 'Target user does not currently hold role: %', p_role_id;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_actor,
    'role.revoked',
    'user_roles',
    p_target_user_id,
    jsonb_build_object('role_id', p_role_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.assign_user_role(uuid, text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_user_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_user_role(uuid, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_user_role(uuid, text) TO authenticated;
