-- ============================================================================
-- communX — Migration 0004: Auth Triggers, Column Guards & Directory View
-- Ensures safe signup onboarding, immutable audit logs, and zero PII leaks.
-- ============================================================================

-- 1. Auto-provision new users on auth.users INSERT
--    Always assigns default role `alumni_member` & membership status `pending`.
--    Ignores any role/verification value supplied in raw_user_meta_data.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_raw_name text;
  v_full_name text;
  v_phone text;
  v_education text;
  v_batch_raw text;
  v_batch_year smallint;
BEGIN
  v_raw_name := trim(COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  IF char_length(v_raw_name) < 2 THEN
    v_full_name := split_part(COALESCE(NEW.email, 'member'), '@', 1);
    IF char_length(v_full_name) < 2 THEN
      v_full_name := 'Member';
    END IF;
  ELSE
    v_full_name := left(v_raw_name, 120);
  END IF;

  v_phone := NULLIF(left(trim(COALESCE(NEW.raw_user_meta_data->>'phone', '')), 32), '');
  v_education := NULLIF(left(trim(COALESCE(NEW.raw_user_meta_data->>'education', '')), 200), '');
  v_batch_raw := trim(COALESCE(NEW.raw_user_meta_data->>'batch_year', ''));

  IF v_batch_raw ~ '^[0-9]{4}$' THEN
    IF v_batch_raw::int BETWEEN 1950 AND 2035 THEN
      v_batch_year := v_batch_raw::smallint;
    END IF;
  END IF;

  INSERT INTO public.profiles (
    id, full_name, initials, email, phone, education, batch_year
  )
  VALUES (
    NEW.id,
    v_full_name,
    public.derive_initials(v_full_name),
    lower(NEW.email),
    v_phone,
    v_education,
    v_batch_year
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (profile_id)
  VALUES (NEW.id)
  ON CONFLICT (profile_id) DO NOTHING;

  INSERT INTO public.memberships (
    profile_id, membership_status, verification_status
  )
  VALUES (
    NEW.id, 'pending', 'pending'
  )
  ON CONFLICT (profile_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role_id, assigned_by)
  VALUES (NEW.id, 'alumni_member', NULL)
  ON CONFLICT (user_id, role_id) DO NOTHING;

  INSERT INTO public.verification_requests (
    profile_id, school_reference, batch_year_claimed, status
  )
  VALUES (
    NEW.id, v_education, v_batch_year, 'pending'
  )
  ON CONFLICT DO NOTHING;

  INSERT INTO public.notifications (
    recipient_id, type, title, message, link_path
  )
  VALUES (
    NEW.id,
    'verification',
    'Membership verification pending',
    'Welcome to communX. Once your email is verified, your membership awaits administrator review. This is separate from email confirmation.',
    '/dashboard/membership'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 2. Sync email updates from auth.users -> public.profiles
CREATE OR REPLACE FUNCTION public.sync_profile_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles
      SET email = lower(NEW.email),
          updated_at = now()
      WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_updated ON auth.users;
CREATE TRIGGER on_auth_user_email_updated
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_email();

REVOKE ALL ON FUNCTION public.sync_profile_email() FROM PUBLIC, anon, authenticated;

-- 0. Fail-closed caller identity helper (immune to SECURITY DEFINER current_user shift)
--    Returns TRUE ONLY for genuine trusted server-side DB maintenance / migrations
--    or service_role requests with no user JWT subject.
--    ALWAYS returns FALSE for authenticated or anonymous client requests, even
--    inside SECURITY DEFINER triggers or SQL Editor simulations using SET LOCAL role.
CREATE OR REPLACE FUNCTION public.is_trusted_db_operation()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT
    COALESCE(current_setting('role', true), '') NOT IN ('authenticated', 'anon')
    AND COALESCE(auth.role(), '') NOT IN ('authenticated', 'anon')
    AND auth.uid() IS NULL
    AND (
      COALESCE(auth.role(), '') = 'service_role'
      OR session_user IN ('postgres', 'supabase_admin')
    );
$$;

REVOKE ALL ON FUNCTION public.is_trusted_db_operation() FROM PUBLIC, anon, authenticated;

-- 3. Guard immutable columns on profiles when edited by ordinary users
CREATE OR REPLACE FUNCTION public.guard_profile_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Keep initials synced if full_name changed
  IF NEW.full_name IS DISTINCT FROM OLD.full_name THEN
    NEW.initials := public.derive_initials(NEW.full_name);
  END IF;

  -- Block direct client alteration of id, email, or created_at
  IF NOT public.is_trusted_db_operation() THEN
    NEW.id := OLD.id;
    NEW.email := OLD.email;
    NEW.created_at := OLD.created_at;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_update ON public.profiles;
CREATE TRIGGER trg_profiles_guard_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_update();

REVOKE ALL ON FUNCTION public.guard_profile_update() FROM PUBLIC, anon, authenticated;

-- 4. Guard notifications so recipients can only update read_at / dismissed_at
CREATE OR REPLACE FUNCTION public.guard_notification_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_trusted_db_operation() THEN
    NEW.id := OLD.id;
    NEW.recipient_id := OLD.recipient_id;
    NEW.type := OLD.type;
    NEW.title := OLD.title;
    NEW.message := OLD.message;
    NEW.link_path := OLD.link_path;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_guard_update ON public.notifications;
CREATE TRIGGER trg_notifications_guard_update
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.guard_notification_update();

REVOKE ALL ON FUNCTION public.guard_notification_update() FROM PUBLIC, anon, authenticated;

-- 5. Cap profile_skills at 20 tags per user (concurrency-safe via xact lock)
CREATE OR REPLACE FUNCTION public.guard_skill_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_count int;
BEGIN
  -- Serialize concurrent inserts for the same profile until commit/rollback
  PERFORM pg_advisory_xact_lock(
    hashtextextended('communx_profile_skills:' || NEW.profile_id::text, 0)
  );

  SELECT count(*) INTO v_count
  FROM public.profile_skills
  WHERE profile_id = NEW.profile_id;

  IF v_count >= 20 THEN
    RAISE EXCEPTION 'Maximum of 20 skills allowed per profile.';
  END IF;

  NEW.skill := trim(NEW.skill);
  IF char_length(NEW.skill) < 2 THEN
    RAISE EXCEPTION 'Skill must be at least 2 characters.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profile_skills_limit ON public.profile_skills;
CREATE TRIGGER trg_profile_skills_limit
  BEFORE INSERT ON public.profile_skills
  FOR EACH ROW EXECUTE FUNCTION public.guard_skill_limit();

-- 6. Make audit_logs strictly append-only (even for super_admin)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is immutable and cannot be updated or deleted.';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- 7. Enforce announcement authorship, draft-only creation & publishing controls
CREATE OR REPLACE FUNCTION public.guard_announcement_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
  v_can_publish boolean;
BEGIN
  -- Allow ONLY genuinely trusted server-side DB maintenance / migrations / service_role
  -- (NEVER uses current_user, which shifts to function owner under SECURITY DEFINER)
  IF public.is_trusted_db_operation() THEN
    RETURN NEW;
  END IF;

  v_actor := auth.uid();
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  v_can_publish := public.has_any_role(
    ARRAY['super_admin', 'admin', 'communications_manager']
  );

  IF TG_OP = 'INSERT' THEN
    -- Force author identity and draft-only starting state
    NEW.author_id := v_actor;
    NEW.status := 'draft';
    NEW.published_at := NULL;

    -- Validate department-scoped creation for non-global managers
    IF NOT v_can_publish THEN
      IF NEW.audience_scope <> 'department'
         OR NEW.target_department_id IS NULL
         OR NOT public.is_department_head_of(NEW.target_department_id)
      THEN
        RAISE EXCEPTION 'Not authorized to create announcements for this audience scope.'
          USING ERRCODE = '42501';
      END IF;
    END IF;

  ELSE
    -- UPDATE: lock immutable ownership columns
    NEW.id := OLD.id;
    NEW.author_id := OLD.author_id;
    NEW.created_at := OLD.created_at;

    -- Only super_admin, admin, or communications_manager may publish/archive
    -- or modify already-published/archived announcements
    IF (
      OLD.status <> 'draft'
      OR NEW.status <> 'draft'
      OR NEW.published_at IS DISTINCT FROM OLD.published_at
    ) AND NOT v_can_publish THEN
      RAISE EXCEPTION 'Only administrators or communications managers may publish or archive announcements.'
        USING ERRCODE = '42501';
    END IF;

    -- Non-global authors cannot widen a department draft into a global scope
    IF NOT v_can_publish THEN
      IF NEW.audience_scope <> 'department'
         OR NEW.target_department_id IS DISTINCT FROM OLD.target_department_id
         OR NOT public.is_department_head_of(OLD.target_department_id)
      THEN
        RAISE EXCEPTION 'Not authorized to change announcement audience scope.'
          USING ERRCODE = '42501';
      END IF;
    END IF;

    -- Manage published_at server-side
    IF NEW.status = 'published' AND OLD.status <> 'published' THEN
      NEW.published_at := COALESCE(NEW.published_at, now());
    ELSIF NEW.status = 'draft' THEN
      NEW.published_at := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_announcements_guard_write ON public.announcements;
CREATE TRIGGER trg_announcements_guard_write
  BEFORE INSERT OR UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.guard_announcement_write();

REVOKE ALL ON FUNCTION public.guard_announcement_write() FROM PUBLIC, anon, authenticated;

-- 8. Align document metadata with private Storage object ownership & folder rules
CREATE OR REPLACE FUNCTION public.guard_document_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
  v_is_admin boolean;
  v_top_folder text;
  v_second_folder text;
  v_obj_owner_id text;
BEGIN
  -- Fail-closed caller identity check (immune to SECURITY DEFINER current_user shift)
  IF public.is_trusted_db_operation() THEN
    RETURN NEW;
  END IF;

  v_actor := auth.uid();
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  v_is_admin := public.is_admin_or_above();

  IF TG_OP = 'INSERT' THEN
    NEW.uploaded_by := v_actor;
  ELSE
    NEW.id := OLD.id;
    NEW.uploaded_by := OLD.uploaded_by;
    NEW.created_at := OLD.created_at;
  END IF;

  -- Validate category/department authorization for visibility changes
  IF NOT v_is_admin THEN
    IF NEW.category = 'finance' AND NOT public.has_role('finance_manager') THEN
      RAISE EXCEPTION 'Only finance managers or admins may manage finance documents.'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.visibility = 'finance_only' AND NOT public.has_role('finance_manager') THEN
      RAISE EXCEPTION 'Not authorized to set finance_only visibility.'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.visibility = 'admins_only' THEN
      RAISE EXCEPTION 'Only administrators may create admins_only documents.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- If attaching a Storage object, verify folder convention & file ownership
  IF NEW.storage_path IS NOT NULL THEN
    IF NEW.storage_path ~ '^/' OR NEW.storage_path ~ '\\' OR position('..' in NEW.storage_path) > 0 THEN
      RAISE EXCEPTION 'Invalid storage path format.';
    END IF;

    v_top_folder := split_part(NEW.storage_path, '/', 1);
    v_second_folder := split_part(NEW.storage_path, '/', 2);

    IF v_top_folder = 'departments' THEN
      IF NEW.department_id IS NULL OR v_second_folder <> NEW.department_id::text THEN
        RAISE EXCEPTION 'Department document storage_path must start with departments/<department_id>/.';
      END IF;
      IF NOT v_is_admin AND NOT public.is_department_head_of(NEW.department_id) THEN
        RAISE EXCEPTION 'Not authorized to attach files for this department.'
          USING ERRCODE = '42501';
      END IF;
    ELSIF v_top_folder <> NEW.category THEN
      RAISE EXCEPTION 'Document storage_path top folder (%) must match category (%).',
        v_top_folder, NEW.category;
    END IF;

    -- Confirm the object exists in private documents bucket & belongs to uploader
    -- Uses canonical owner_id (text) with safe fallback to legacy owner (uuid::text)
    IF TG_OP = 'INSERT' OR NEW.storage_path IS DISTINCT FROM OLD.storage_path THEN
      SELECT COALESCE(NULLIF(o.owner_id, ''), o.owner::text)
        INTO v_obj_owner_id
      FROM storage.objects o
      WHERE o.bucket_id = 'documents'
        AND o.name = NEW.storage_path;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Referenced file does not exist in private documents storage.';
      END IF;

      IF NOT v_is_admin AND (v_obj_owner_id IS NULL OR v_obj_owner_id <> v_actor::text) THEN
        RAISE EXCEPTION 'Cannot associate a document record with a file you do not own.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_documents_guard_write ON public.documents;
CREATE TRIGGER trg_documents_guard_write
  BEFORE INSERT OR UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.guard_document_write();

REVOKE ALL ON FUNCTION public.guard_document_write() FROM PUBLIC, anon, authenticated;

-- 9. Guard department code/status edits so department heads edit descriptive fields only
CREATE OR REPLACE FUNCTION public.guard_department_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Fail-closed caller identity check (immune to SECURITY DEFINER current_user shift)
  IF public.is_trusted_db_operation() THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_admin_or_above() THEN
    NEW.id := OLD.id;
    NEW.code := OLD.code;
    NEW.status := OLD.status;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_departments_guard_update ON public.departments;
CREATE TRIGGER trg_departments_guard_update
  BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.guard_department_update();

REVOKE ALL ON FUNCTION public.guard_department_update() FROM PUBLIC, anon, authenticated;

-- 10. Note on Member Directory privacy:
--     To prevent verified members from ever querying another member's email or
--     phone via PostgREST on public.profiles, directory reads are served ONLY
--     through the sanitized SECURITY DEFINER RPC public.get_directory_profiles()
--     defined in 0005_security_functions_rpcs.sql.
