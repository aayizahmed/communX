-- ============================================================================
-- communX — Migration 0002: Core Identity, Membership & RBAC Tables
-- Contains: departments, roles, profiles, profile_skills, memberships,
--           user_roles, user_preferences
-- ============================================================================

-- 1. departments
CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9.\-]{2,16}$'),
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  description text CHECK (description IS NULL OR char_length(description) <= 600),
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_departments_status ON public.departments (status);

CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. roles (11 confirmed roles seeded in supabase/seed.sql)
CREATE TABLE IF NOT EXISTS public.roles (
  id text PRIMARY KEY CHECK (id ~ '^[a-z_]{3,32}$'),
  label text NOT NULL UNIQUE,
  tier text NOT NULL CHECK (tier IN ('administration', 'leadership', 'operations', 'community')),
  description text NOT NULL,
  is_privileged boolean NOT NULL DEFAULT false,
  can_access_admin boolean NOT NULL DEFAULT false,
  sort_order smallint NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. profiles (1:1 with auth.users — zero role or verification flags here)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
  initials text NOT NULL DEFAULT 'CX' CHECK (char_length(initials) BETWEEN 1 AND 3),
  email text NOT NULL UNIQUE,
  phone text CHECK (phone IS NULL OR char_length(phone) <= 32),
  education text CHECK (education IS NULL OR char_length(education) <= 200),
  batch_year smallint CHECK (batch_year IS NULL OR batch_year BETWEEN 1950 AND 2035),
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  profession text CHECK (profession IS NULL OR char_length(profession) <= 120),
  organisation text CHECK (organisation IS NULL OR char_length(organisation) <= 140),
  location text CHECK (location IS NULL OR char_length(location) <= 120),
  bio text CHECK (bio IS NULL OR char_length(bio) <= 800),
  avatar_path text,
  avatar_preset text NOT NULL DEFAULT 'forest'
    CHECK (avatar_preset IN ('forest', 'sage', 'champagne', 'charcoal')),
  profile_theme text NOT NULL DEFAULT 'forest'
    CHECK (profile_theme IN ('forest', 'sage', 'soft_sage', 'champagne', 'charcoal')),
  volunteer_interest boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_batch_year ON public.profiles (batch_year);
CREATE INDEX IF NOT EXISTS idx_profiles_department_id ON public.profiles (department_id);
CREATE INDEX IF NOT EXISTS idx_profiles_full_name_trgm
  ON public.profiles USING gin (full_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_profession_trgm
  ON public.profiles USING gin (COALESCE(profession, '') gin_trgm_ops);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. profile_skills
CREATE TABLE IF NOT EXISTS public.profile_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill text NOT NULL CHECK (char_length(trim(skill)) BETWEEN 2 AND 40),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profile_skills_profile_id ON public.profile_skills (profile_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_profile_skills_lower
  ON public.profile_skills (profile_id, lower(trim(skill)));

-- 5. memberships (strictly separate from auth.users.email_confirmed_at)
CREATE TABLE IF NOT EXISTS public.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_code text UNIQUE,
  membership_status text NOT NULL DEFAULT 'pending'
    CHECK (membership_status IN ('pending', 'active', 'suspended', 'archived')),
  verification_status text NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'in_review', 'verified', 'rejected')),
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  rejection_reason text CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_memberships_verified_at
    CHECK (verification_status <> 'verified' OR verified_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_memberships_verification_status
  ON public.memberships (verification_status);
CREATE INDEX IF NOT EXISTS idx_memberships_membership_status
  ON public.memberships (membership_status);

CREATE TRIGGER trg_memberships_updated_at
  BEFORE UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. user_roles (server-controlled RBAC assignments)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id text NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles (user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON public.user_roles (role_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_department_id
  ON public.user_roles (department_id) WHERE department_id IS NOT NULL;

-- 7. user_preferences (privacy-first defaults)
CREATE TABLE IF NOT EXISTS public.user_preferences (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email_digest boolean NOT NULL DEFAULT true,
  community_updates boolean NOT NULL DEFAULT true,
  directory_visible boolean NOT NULL DEFAULT false,
  compact_tables boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
