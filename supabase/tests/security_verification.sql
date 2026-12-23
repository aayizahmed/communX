-- ============================================================================
-- communX — Phase 2.2 Executable Staging Security Verification Suite
-- Run inside a STAGING Supabase project SQL Editor AFTER applying
-- migrations 0001–0007 and seed.sql.
--
-- PART 1 (Automated Catalog Audits): Read-only queries verifying metadata.
-- PART 2 (Executable Behavioral Tests): Self-contained DO block that
--   creates temporary test records, exercises EVERY Phase 2.2 trigger & RPC
--   invariant under simulated authenticated/anon/trusted contexts, raises an
--   exception immediately if ANY test fails, and rolls everything back cleanly!
-- PART 3 (Manual Concurrency / Two-Session Tests): Instructions for tests that
--   require two simultaneous database sessions.
-- ============================================================================

-- ============================================================================
-- PART 1: AUTOMATED CATALOG AUDITS (read-only)
-- ============================================================================

-- 1A. Every SECURITY DEFINER function pins search_path = '' (Expect: 0 rows)
SELECT
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS args,
  p.proconfig AS config
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef = true
  AND (
    p.proconfig IS NULL
    OR NOT ('search_path=""' = ANY(p.proconfig) OR 'search_path=' = ANY(p.proconfig))
  );

-- 1B. Zero trigger functions still rely on current_user inside executable code (Expect: 0 rows)
--     Strips block comments (/* ... */) and line comments (-- ...) before matching.
SELECT p.proname AS function_name
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname LIKE 'guard_%'
  AND regexp_replace(
        regexp_replace(pg_get_functiondef(p.oid), '/\*[\s\S]*?\*/', '', 'g'),
        '--[^\r\n]*',
        '',
        'g'
      ) ~* '\mcurrent_user\M';

-- 1C. RLS enabled on all 12 public tables (Expect: 12 rows, all true)
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
ORDER BY c.relname;

-- 1D. member_code_seq denied to anon & authenticated (Expect: all false)
SELECT
  has_sequence_privilege('anon', 'public.member_code_seq', 'USAGE') AS anon_usage,
  has_sequence_privilege('authenticated', 'public.member_code_seq', 'USAGE') AS auth_usage,
  has_sequence_privilege('authenticated', 'public.member_code_seq', 'SELECT') AS auth_select;

-- 1E. is_trusted_db_operation() denied to anon & authenticated (Expect: all false)
SELECT
  has_function_privilege('anon', 'public.is_trusted_db_operation()', 'EXECUTE') AS anon_exec,
  has_function_privilege('authenticated', 'public.is_trusted_db_operation()', 'EXECUTE') AS auth_exec;

-- 1F. Zero table grants for anon (Expect: 0 rows)
SELECT table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee = 'anon';

-- 1G. Storage buckets private with exact size/MIME restrictions
SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('avatars', 'documents')
ORDER BY id;

-- ============================================================================
-- PART 2: EXECUTABLE BEHAVIORAL TESTS (fail-safe unconditional rollback)
-- Defense in depth:
--   1. Wrapped in explicit BEGIN ... ROLLBACK when run as a complete block.
--   2. Ends with an unconditional RAISE EXCEPTION sentinel ('CX999' /
--      ALL_TESTS_PASSED_INTENTIONAL_ROLLBACK) so EVEN accidental standalone
--      execution of ONLY the DO block is guaranteed to abort and roll back
--      100% of temporary test records.
--   3. Expected security rejections are checked against both SQLSTATE and
--      error message; any unexpected SQL error aborts immediately and rolls back.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_admin_id   uuid := gen_random_uuid();
  v_head_a_id  uuid := gen_random_uuid();
  v_head_b_id  uuid := gen_random_uuid();
  v_member_id  uuid := gen_random_uuid();
  v_unconf_id  uuid := gen_random_uuid();

  v_dept_a_id  uuid;
  v_dept_b_id  uuid;

  v_ann_id     uuid;
  v_ann_author uuid;
  v_ann_status text;
  v_ann_pub    timestamptz;
  v_dept_code  text;
  v_dept_stat  text;
  v_dept_desc  text;
  v_prof_email text;
  v_prof_bio   text;
  v_req_unconf uuid;

  v_blocked    boolean;
  v_row_count  int;
  v_err_state  text;
  v_err_msg    text;
  v_pass_count int := 0;
BEGIN
  -- ------------------------------------------------------------------------
  -- Prerequisite check: ensure seed.sql has populated required roles
  -- ------------------------------------------------------------------------
  IF (
    SELECT count(*)
    FROM public.roles
    WHERE id IN ('alumni_member', 'admin', 'department_head')
  ) < 3 THEN
    RAISE EXCEPTION 'TEST_FAILED [Prerequisite]: Required roles missing from public.roles. Execute supabase/seed.sql before running Part 2.';
  END IF;

  -- ------------------------------------------------------------------------
  -- Setup (runs as trusted postgres owner — also verifies trusted maintenance!)
  -- ------------------------------------------------------------------------
  IF NOT public.is_trusted_db_operation() THEN
    RAISE EXCEPTION 'TEST_FAILED [Setup]: expected is_trusted_db_operation() = true for postgres owner.';
  END IF;

  INSERT INTO public.departments (code, name, description, status)
  VALUES ('TA01', 'Test Dept A', 'Temp staging dept A', 'active')
  RETURNING id INTO v_dept_a_id;

  INSERT INTO public.departments (code, name, description, status)
  VALUES ('TB01', 'Test Dept B', 'Temp staging dept B', 'active')
  RETURNING id INTO v_dept_b_id;

  -- Create temporary auth.users (triggers auto-create profiles/memberships/roles)
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_admin_id,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-admin@example.invalid',  'x', now(), '{"full_name":"Test Admin"}',  now(), now()),
    (v_head_a_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-heada@example.invalid',  'x', now(), '{"full_name":"Test Head A"}', now(), now()),
    (v_head_b_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-headb@example.invalid',  'x', now(), '{"full_name":"Test Head B"}', now(), now()),
    (v_member_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-member@example.invalid', 'x', now(), '{"full_name":"Test Member"}', now(), now()),
    (v_unconf_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-unconf@example.invalid', 'x', NULL,  '{"full_name":"Test Unconf"}', now(), now());

  -- Assign roles directly as trusted DB owner
  INSERT INTO public.user_roles (user_id, role_id, department_id)
  VALUES
    (v_admin_id,  'admin',           NULL),
    (v_head_a_id, 'department_head', v_dept_a_id),
    (v_head_b_id, 'department_head', v_dept_b_id);

  -- Create a private storage object owned by Head B inside Dept B
  INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
  VALUES ('documents', 'departments/' || v_dept_b_id::text || '/secret-b.pdf', v_head_b_id, v_head_b_id::text);

  -- Create a private storage object owned by Admin inside membership/
  INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
  VALUES ('documents', 'membership/admin-file.pdf', v_admin_id, v_admin_id::text);

  SELECT id INTO v_req_unconf
  FROM public.verification_requests
  WHERE profile_id = v_unconf_id
  LIMIT 1;

  IF v_req_unconf IS NULL THEN
    RAISE EXCEPTION 'TEST_FAILED [Setup]: handle_new_user() did not create verification_request for unconfirmed user.';
  END IF;

  -- ------------------------------------------------------------------------
  -- TEST 1: Trusted maintenance CAN update department code & publish announcement
  -- ------------------------------------------------------------------------
  INSERT INTO public.announcements (title, body, audience_scope, status, published_at, author_id)
  VALUES ('Trusted Maintenance Note', 'Created by migration owner.', 'all_members', 'published', now(), v_admin_id);
  UPDATE public.departments SET code = 'TA02' WHERE id = v_dept_a_id;
  SELECT code INTO v_dept_code FROM public.departments WHERE id = v_dept_a_id;
  IF v_dept_code <> 'TA02' THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 1]: Trusted DB maintenance could not update department code.';
  END IF;
  v_pass_count := v_pass_count + 1;
  RAISE NOTICE 'PASS [Test 1]: Trusted DB maintenance works as intended.';

  -- ------------------------------------------------------------------------
  -- TEST 2: Authenticated client cannot invoke trusted helper directly,
  --         and CANNOT spoof announcement author_id or publish directly
  -- ------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_head_a_id, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL role = authenticated';

  v_blocked := false;
  BEGIN
    PERFORM public.is_trusted_db_operation();
  EXCEPTION
    WHEN insufficient_privilege THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      IF v_err_msg ILIKE '%permission denied%' THEN
        v_blocked := true;
      ELSE
        RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 2a] (SQLSTATE %): %', v_err_state, v_err_msg;
      END IF;
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 2a] (SQLSTATE %): %', v_err_state, v_err_msg;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 2a]: Authenticated client could invoke is_trusted_db_operation() directly!';
  END IF;

  INSERT INTO public.announcements (
    title, body, audience_scope, target_department_id, author_id, status, published_at
  )
  VALUES (
    'Head A Draft Test', 'Testing authorship & draft enforcement.',
    'department', v_dept_a_id, v_admin_id, 'published', now()
  )
  RETURNING id, author_id, status, published_at
  INTO v_ann_id, v_ann_author, v_ann_status, v_ann_pub;

  IF v_ann_author <> v_head_a_id OR v_ann_status <> 'draft' OR v_ann_pub IS NOT NULL THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 2b]: Spoofed author/status leaked (author=%, status=%, pub=%)',
      v_ann_author, v_ann_status, v_ann_pub;
  END IF;
  v_pass_count := v_pass_count + 1;
  RAISE NOTICE 'PASS [Test 2]: Trusted helper denied; announcement author forced to auth.uid() and status forced to draft.';

  -- ------------------------------------------------------------------------
  -- TEST 3: Department Head CANNOT directly publish announcement
  -- ------------------------------------------------------------------------
  v_blocked := false;
  BEGIN
    UPDATE public.announcements SET status = 'published' WHERE id = v_ann_id;
  EXCEPTION
    WHEN insufficient_privilege THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      IF v_err_msg ILIKE '%publish%' OR v_err_msg ILIKE '%row-level security%' THEN
        v_blocked := true;
      ELSE
        RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 3] (SQLSTATE %): %', v_err_state, v_err_msg;
      END IF;
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 3] (SQLSTATE %): %', v_err_state, v_err_msg;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 3]: Department head was allowed to publish an announcement!';
  END IF;
  v_pass_count := v_pass_count + 1;
  RAISE NOTICE 'PASS [Test 3]: Department head blocked from publishing announcement (expected 42501).';

  -- ------------------------------------------------------------------------
  -- TEST 4: Department Head CANNOT attach another department's / user's private document
  -- ------------------------------------------------------------------------
  v_blocked := false;
  BEGIN
    INSERT INTO public.documents (title, category, department_id, storage_path, visibility)
    VALUES ('Hijack Attempt', 'records', v_dept_b_id, 'departments/' || v_dept_b_id::text || '/secret-b.pdf', 'leadership');
  EXCEPTION
    WHEN insufficient_privilege THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      IF v_err_msg ILIKE '%not authorized to attach files for this department%'
         OR v_err_msg ILIKE '%row-level security%'
      THEN
        v_blocked := true;
      ELSE
        RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 4a] (SQLSTATE %): %', v_err_state, v_err_msg;
      END IF;
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 4a] (SQLSTATE %): %', v_err_state, v_err_msg;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 4a]: Head A attached Dept B private document!';
  END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.documents (title, category, storage_path, visibility)
    VALUES ('Admin File Hijack', 'membership', 'membership/admin-file.pdf', 'leadership');
  EXCEPTION
    WHEN insufficient_privilege THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      IF v_err_msg ILIKE '%do not own%'
         OR v_err_msg ILIKE '%row-level security%'
      THEN
        v_blocked := true;
      ELSE
        RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 4b] (SQLSTATE %): %', v_err_state, v_err_msg;
      END IF;
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 4b] (SQLSTATE %): %', v_err_state, v_err_msg;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 4b]: Head A attached Admin private file!';
  END IF;
  v_pass_count := v_pass_count + 1;
  RAISE NOTICE 'PASS [Test 4]: Cross-user & cross-department document attachment blocked (expected 42501).';

  -- ------------------------------------------------------------------------
  -- TEST 5: Department Head CANNOT modify protected department fields (code, status)
  --         AND permitted description update actually succeeds
  -- ------------------------------------------------------------------------
  UPDATE public.departments
  SET code = 'HACK', status = 'archived', description = 'Updated desc by head'
  WHERE id = v_dept_a_id;

  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  IF v_row_count <> 1 THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 5]: Expected 1 department row updated, got %.', v_row_count;
  END IF;

  SELECT code, status, description
    INTO v_dept_code, v_dept_stat, v_dept_desc
  FROM public.departments WHERE id = v_dept_a_id;

  IF v_dept_code <> 'TA02' OR v_dept_stat <> 'active' OR v_dept_desc IS DISTINCT FROM 'Updated desc by head' THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 5]: Unexpected department state (code=%, status=%, description=%)!',
      v_dept_code, v_dept_stat, v_dept_desc;
  END IF;
  v_pass_count := v_pass_count + 1;
  RAISE NOTICE 'PASS [Test 5]: Protected department fields (code, status) stayed locked while description updated.';

  -- ------------------------------------------------------------------------
  -- TEST 6: Unauthenticated anon context cannot invoke trusted helper
  -- ------------------------------------------------------------------------
  EXECUTE 'RESET role';
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  EXECUTE 'SET LOCAL role = anon';

  v_blocked := false;
  BEGIN
    PERFORM public.is_trusted_db_operation();
  EXCEPTION
    WHEN insufficient_privilege THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      IF v_err_msg ILIKE '%permission denied%' THEN
        v_blocked := true;
      ELSE
        RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 6] (SQLSTATE %): %', v_err_state, v_err_msg;
      END IF;
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 6] (SQLSTATE %): %', v_err_state, v_err_msg;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 6]: Anon client could invoke is_trusted_db_operation() directly!';
  END IF;
  v_pass_count := v_pass_count + 1;
  RAISE NOTICE 'PASS [Test 6]: Anon client denied direct access to is_trusted_db_operation() (expected 42501).';

  -- ------------------------------------------------------------------------
  -- TEST 6b: Authenticated profile edit succeeds via SECURITY DEFINER trigger
  --          while immutable email column remains locked!
  -- ------------------------------------------------------------------------
  EXECUTE 'RESET role';
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_member_id, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL role = authenticated';

  UPDATE public.profiles
  SET bio = 'Updated bio', email = 'spoofed@example.invalid'
  WHERE id = v_member_id;

  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  IF v_row_count <> 1 THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 6b]: Expected 1 profile row updated, got %.', v_row_count;
  END IF;

  SELECT email, bio
    INTO v_prof_email, v_prof_bio
  FROM public.profiles
  WHERE id = v_member_id;

  IF v_prof_email IS DISTINCT FROM 'test-member@example.invalid'
     OR v_prof_bio IS DISTINCT FROM 'Updated bio'
  THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 6b]: Unexpected profile state (email=%, bio=%)!',
      v_prof_email, v_prof_bio;
  END IF;
  v_pass_count := v_pass_count + 1;
  RAISE NOTICE 'PASS [Test 6b]: Profile bio updated while profiles.email stayed locked.';

  -- ------------------------------------------------------------------------
  -- TEST 7: Admin CANNOT approve an applicant whose email is unconfirmed
  -- ------------------------------------------------------------------------
  EXECUTE 'RESET role';
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);
  EXECUTE 'SET LOCAL role = authenticated';

  v_blocked := false;
  BEGIN
    PERFORM public.review_verification_request(v_req_unconf, 'approved', 'Should fail');
  EXCEPTION
    WHEN invalid_parameter_value THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      IF v_err_msg ILIKE '%email must be confirmed%' THEN
        v_blocked := true;
      ELSE
        RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 7] (SQLSTATE %): %', v_err_state, v_err_msg;
      END IF;
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS v_err_state = RETURNED_SQLSTATE, v_err_msg = MESSAGE_TEXT;
      RAISE EXCEPTION 'UNEXPECTED_ERROR [Test 7] (SQLSTATE %): %', v_err_state, v_err_msg;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'TEST_FAILED [Test 7]: Approved membership for user with unconfirmed email!';
  END IF;
  v_pass_count := v_pass_count + 1;
  RAISE NOTICE 'PASS [Test 7]: Unconfirmed email approval rejected (expected 22023).';

  EXECUTE 'RESET role';

  -- ------------------------------------------------------------------------
  -- FAIL-SAFE ROLLBACK SENTINEL:
  -- Unconditionally raises a custom SQLSTATE ('CX999') so PostgreSQL MUST
  -- abort and roll back ALL temporary test records — EVEN if someone executes
  -- ONLY this DO block without the surrounding BEGIN ... ROLLBACK.
  -- ------------------------------------------------------------------------
  RAISE EXCEPTION 'ALL_TESTS_PASSED_INTENTIONAL_ROLLBACK: %/8 assertions passed. All temporary test rows were rolled back safely.',
    v_pass_count
    USING ERRCODE = 'CX999';
END;
$$;

ROLLBACK;

-- ============================================================================
-- PART 3: MANUAL TWO-SESSION CONCURRENCY TESTS (communx-staging ONLY)
-- Requires TWO separate psql connections to communx-staging (lfaihifnxxlhqbquuqat).
-- Do NOT run in Supabase Dashboard SQL Editor (HTTP requests do not hold open
-- BEGIN transactions across tabs). Do NOT execute against production.
-- ============================================================================
--
-- ----------------------------------------------------------------------------
-- M2. CONCURRENT 20-SKILL CAP
-- ----------------------------------------------------------------------------
-- [M2 Step 1 — Prep in Session A (as postgres)]
--   DO $$
--   DECLARE
--     v_uid uuid := gen_random_uuid();
--     i int;
--   BEGIN
--     IF EXISTS (SELECT 1 FROM auth.users WHERE email = 'm2-test-skill@example.invalid') THEN
--       RAISE EXCEPTION 'ABORT: Disposable user m2-test-skill@example.invalid already exists. Run M2 Cleanup first.';
--     END IF;
--     IF NOT EXISTS (SELECT 1 FROM public.roles WHERE id = 'alumni_member') THEN
--       RAISE EXCEPTION 'ABORT: public.roles not seeded. Run supabase/seed.sql first.';
--     END IF;
--     INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
--     VALUES (v_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm2-test-skill@example.invalid', 'x', now(), '{"full_name":"M2 Test User"}', now(), now());
--     FOR i IN 1..19 LOOP
--       INSERT INTO public.profile_skills (profile_id, skill)
--       VALUES (v_uid, 'M2-Skill-' || lpad(i::text, 2, '0'));
--     END LOOP;
--   END $$;
--
-- [M2 Step 2 — Session A (hold transaction open; do NOT commit yet)]
--   BEGIN;
--   SELECT set_config('request.jwt.claims', json_build_object('sub', (SELECT id FROM auth.users WHERE email = 'm2-test-skill@example.invalid'), 'role', 'authenticated')::text, true);
--   SET LOCAL role = authenticated;
--   SET LOCAL statement_timeout = '30s';
--   INSERT INTO public.profile_skills (profile_id, skill)
--   VALUES (auth.uid(), 'M2-Skill-20A');
--   -- PAUSE HERE (keep Session A open holding the per-profile advisory lock)
--
-- [M2 Step 3 — Session B (run while Session A is open)]
--   BEGIN;
--   SELECT set_config('request.jwt.claims', json_build_object('sub', (SELECT id FROM auth.users WHERE email = 'm2-test-skill@example.invalid'), 'role', 'authenticated')::text, true);
--   SET LOCAL role = authenticated;
--   SET LOCAL statement_timeout = '30s';
--   INSERT INTO public.profile_skills (profile_id, skill)
--   VALUES (auth.uid(), 'M2-Skill-20B');
--   -- EXPECTED: Session B BLOCKS on pg_advisory_xact_lock until Step 4 (or aborts after 30s).
--
-- [M2 Step 4 — Session A (commit while Session B is waiting)]
--   COMMIT;
--   -- EXPECTED in Session A: COMMIT succeeds (20 skills stored).
--   -- EXPECTED in Session B: Immediately unblocks and fails with:
--   --   ERROR: Maximum of 20 skills allowed per profile.
--   -- Then in Session B run:
--   ROLLBACK;
--
-- [M2 Step 5 — Cleanup & Verification (Session A, after both sessions finish)]
--   DO $$
--   DECLARE
--     v_m2_uid uuid;
--     v_users int;
--     v_skills int;
--   BEGIN
--     SELECT id INTO v_m2_uid FROM auth.users WHERE email = 'm2-test-skill@example.invalid';
--     IF v_m2_uid IS NOT NULL THEN
--       DELETE FROM auth.users WHERE id = v_m2_uid;
--       SELECT count(*) INTO v_skills FROM public.profile_skills WHERE profile_id = v_m2_uid;
--     ELSE
--       v_skills := 0;
--       RAISE NOTICE 'M2 cleanup -> disposable user m2-test-skill@example.invalid not found (already absent).';
--     END IF;
--     SELECT count(*) INTO v_users FROM auth.users WHERE email = 'm2-test-skill@example.invalid';
--     RAISE NOTICE 'M2 cleanup -> remaining_m2_users=%, remaining_m2_skills=%', v_users, v_skills;
--   END $$;
--
-- ----------------------------------------------------------------------------
-- M1. CONCURRENT LAST SUPER ADMIN PROTECTION
-- ----------------------------------------------------------------------------
-- [M1 Step 1 — Prep in Session A (as postgres; aborts if any super_admin exists)]
--   DO $$
--   DECLARE
--     v_sa1 uuid := gen_random_uuid();
--     v_sa2 uuid := gen_random_uuid();
--   BEGIN
--     IF EXISTS (SELECT 1 FROM public.user_roles WHERE role_id = 'super_admin') THEN
--       RAISE EXCEPTION 'ABORT: Staging already has super_admin row(s). Run M1 only before bootstrapping real Super Admin.';
--     END IF;
--     IF EXISTS (SELECT 1 FROM auth.users WHERE email IN ('m1-test-sa1@example.invalid', 'm1-test-sa2@example.invalid')) THEN
--       RAISE EXCEPTION 'ABORT: Disposable M1 users already exist. Run M1 Cleanup first.';
--     END IF;
--     INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
--     VALUES
--       (v_sa1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-test-sa1@example.invalid', 'x', now(), '{"full_name":"M1 Test SA1"}', now(), now()),
--       (v_sa2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'm1-test-sa2@example.invalid', 'x', now(), '{"full_name":"M1 Test SA2"}', now(), now());
--     INSERT INTO public.user_roles (user_id, role_id, assigned_by)
--     VALUES (v_sa1, 'super_admin', NULL), (v_sa2, 'super_admin', NULL);
--   END $$;
--
-- [M1 Step 2 — Session A (hold transaction open; do NOT commit yet)]
--   BEGIN;
--   SELECT set_config('request.jwt.claims', json_build_object('sub', (SELECT id FROM auth.users WHERE email = 'm1-test-sa1@example.invalid'), 'role', 'authenticated')::text, true);
--   SELECT set_config('app.m1_target', (SELECT id::text FROM auth.users WHERE email = 'm1-test-sa2@example.invalid'), true);
--   SET LOCAL role = authenticated;
--   SET LOCAL statement_timeout = '30s';
--   SELECT public.revoke_user_role(current_setting('app.m1_target')::uuid, 'super_admin');
--   -- PAUSE HERE (keep Session A open holding communx_super_admin_lock)
--
-- [M1 Step 3 — Session B (run while Session A is open)]
--   BEGIN;
--   SELECT set_config('request.jwt.claims', json_build_object('sub', (SELECT id FROM auth.users WHERE email = 'm1-test-sa1@example.invalid'), 'role', 'authenticated')::text, true);
--   SELECT set_config('app.m1_target', (SELECT id::text FROM auth.users WHERE email = 'm1-test-sa2@example.invalid'), true);
--   SET LOCAL role = authenticated;
--   SET LOCAL statement_timeout = '30s';
--   SELECT public.revoke_user_role(current_setting('app.m1_target')::uuid, 'super_admin');
--   -- EXPECTED: Session B BLOCKS on pg_advisory_xact_lock until Step 4 (or aborts after 30s).
--
-- [M1 Step 4 — Session A (commit while Session B is waiting)]
--   COMMIT;
--   -- EXPECTED in Session A: COMMIT succeeds (1 super_admin remains).
--   -- EXPECTED in Session B: Immediately unblocks and fails with:
--   --   ERROR: Cannot revoke the last remaining super_admin account.
--   -- Then in Session B run:
--   ROLLBACK;
--
-- [M1 Step 5 — Cleanup & Verification (Session A, after both sessions finish)]
--   -- NOTE: public.audit_logs is immutable and retains 1 benign 'role.revoked'
--   -- row with actor_id = NULL and target_id = <m1-test-sa2 id> (from Session A's committed revocation).
--   DO $$
--   DECLARE
--     v_sa2_uid uuid;
--     v_users int;
--     v_sa int;
--     v_test_audit int;
--   BEGIN
--     SELECT id INTO v_sa2_uid FROM auth.users WHERE email = 'm1-test-sa2@example.invalid';
--     DELETE FROM auth.users WHERE email IN ('m1-test-sa1@example.invalid', 'm1-test-sa2@example.invalid');
--     SELECT count(*) INTO v_users FROM auth.users WHERE email IN ('m1-test-sa1@example.invalid', 'm1-test-sa2@example.invalid');
--     SELECT count(*) INTO v_sa FROM public.user_roles WHERE role_id = 'super_admin';
--     IF v_sa2_uid IS NOT NULL THEN
--       SELECT count(*) INTO v_test_audit
--       FROM public.audit_logs
--       WHERE action = 'role.revoked'
--         AND target_table = 'user_roles'
--         AND target_id = v_sa2_uid
--         AND metadata->>'role_id' = 'super_admin';
--     ELSE
--       v_test_audit := 0;
--       RAISE NOTICE 'M1 cleanup -> disposable user m1-test-sa2@example.invalid not found; skipping target_id audit lookup.';
--     END IF;
--     RAISE NOTICE 'M1 cleanup -> remaining_m1_users=%, remaining_super_admins=%, m1_test_audit_rows=%', v_users, v_sa, v_test_audit;
--   END $$;
