-- ============================================================================
-- communX — ONE-TIME PRIVATE SUPER ADMIN BOOTSTRAP
-- DO NOT place this file inside supabase/migrations/.
-- Run MANUALLY ONCE inside the Supabase SQL Editor by the project owner
-- AFTER the owner account has signed up AND verified its email address.
--
-- Self-locking: raises an exception if ANY super_admin already exists.
-- ============================================================================

DO $$
DECLARE
  -- REPLACE this email before running once in Supabase SQL Editor:
  v_owner_email constant text := 'REPLACE_WITH_OWNER_EMAIL@example.com';

  v_existing_super int;
  v_owner_id uuid;
  v_confirmed_at timestamptz;
  v_member_code text;
BEGIN
  IF v_owner_email = 'REPLACE_WITH_OWNER_EMAIL@example.com' THEN
    RAISE EXCEPTION 'Please replace v_owner_email with the verified owner email before executing.';
  END IF;

  -- Serialize against concurrent bootstrap / role operations
  PERFORM pg_advisory_xact_lock(hashtextextended('communx_super_admin_lock', 0));

  SELECT count(*) INTO v_existing_super
  FROM public.user_roles
  WHERE role_id = 'super_admin';

  IF v_existing_super > 0 THEN
    RAISE EXCEPTION 'Bootstrap locked: a super_admin account already exists. Use public.assign_user_role() as Super Admin instead.';
  END IF;

  SELECT id, email_confirmed_at INTO v_owner_id, v_confirmed_at
  FROM auth.users
  WHERE lower(email) = lower(trim(v_owner_email));

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'No auth.users account found for email: %', v_owner_email;
  END IF;

  IF v_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Owner account email must be verified before bootstrapping super_admin.';
  END IF;

  -- Assign super_admin and verified_alumni
  INSERT INTO public.user_roles (user_id, role_id, assigned_by)
  VALUES
    (v_owner_id, 'super_admin', NULL),
    (v_owner_id, 'verified_alumni', NULL)
  ON CONFLICT (user_id, role_id) DO NOTHING;

  -- Verify owner membership & allocate first member code
  SELECT m.member_code INTO v_member_code
  FROM public.memberships m
  WHERE m.profile_id = v_owner_id;

  IF v_member_code IS NULL THEN
    v_member_code := public.next_member_code();
  END IF;

  UPDATE public.memberships
  SET verification_status = 'verified',
      membership_status = 'active',
      member_code = v_member_code,
      verified_by = v_owner_id,
      verified_at = now(),
      rejection_reason = NULL
  WHERE profile_id = v_owner_id;

  UPDATE public.verification_requests
  SET status = 'approved',
      reviewer_id = v_owner_id,
      review_note = 'Initial Super Admin bootstrap',
      reviewed_at = now()
  WHERE profile_id = v_owner_id
    AND status IN ('pending', 'in_review');

  INSERT INTO public.audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_owner_id,
    'bootstrap.super_admin',
    'user_roles',
    v_owner_id,
    jsonb_build_object('member_code', v_member_code)
  );

  RAISE NOTICE 'Success: % bootstrapped as first super_admin (%).', v_owner_email, v_member_code;
END;
$$;
