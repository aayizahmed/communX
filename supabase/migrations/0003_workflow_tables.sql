-- ============================================================================
-- communX — Migration 0003: Workflow, Communication, Documents & Audit Tables
-- Contains: verification_requests, notifications, announcements, documents,
--           audit_logs
-- ============================================================================

-- 8. verification_requests (review history & resubmissions)
CREATE TABLE IF NOT EXISTS public.verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_reference text CHECK (school_reference IS NULL OR char_length(school_reference) <= 500),
  batch_year_claimed smallint CHECK (batch_year_claimed IS NULL OR batch_year_claimed BETWEEN 1950 AND 2035),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_review', 'approved', 'rejected')),
  reviewer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_note text CHECK (review_note IS NULL OR char_length(review_note) <= 600),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_verification_requests_open
  ON public.verification_requests (profile_id)
  WHERE status IN ('pending', 'in_review');

CREATE INDEX IF NOT EXISTS idx_verification_requests_status
  ON public.verification_requests (status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_verification_requests_profile_id
  ON public.verification_requests (profile_id);
CREATE INDEX IF NOT EXISTS idx_verification_requests_reviewer_id
  ON public.verification_requests (reviewer_id);

CREATE TRIGGER trg_verification_requests_updated_at
  BEFORE UPDATE ON public.verification_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('system', 'verification', 'announcement', 'role', 'profile')),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 140),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 2 AND 1000),
  link_path text CHECK (link_path IS NULL OR link_path LIKE '/%'),
  read_at timestamptz,
  dismissed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_feed
  ON public.notifications (recipient_id, created_at DESC)
  WHERE dismissed_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
  ON public.notifications (recipient_id)
  WHERE read_at IS NULL AND dismissed_at IS NULL;

-- 10. announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 160),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 3 AND 4000),
  audience_scope text NOT NULL DEFAULT 'all_members'
    CHECK (audience_scope IN ('all_members', 'verified_only', 'leadership', 'department')),
  target_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_announcements_dept_target
    CHECK (audience_scope <> 'department' OR target_department_id IS NOT NULL),
  CONSTRAINT chk_announcements_published_at
    CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_announcements_status_published
  ON public.announcements (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_author_id ON public.announcements (author_id);
CREATE INDEX IF NOT EXISTS idx_announcements_dept ON public.announcements (target_department_id);

CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. documents (metadata index for private Storage bucket `documents`)
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  category text NOT NULL CHECK (category IN ('governance', 'membership', 'identity', 'records', 'finance')),
  description text CHECK (description IS NULL OR char_length(description) <= 600),
  storage_path text CHECK (
    storage_path IS NULL
    OR (
      storage_path !~ '^/'
      AND storage_path !~ '\\'
      AND position('..' in storage_path) = 0
      AND char_length(storage_path) <= 400
    )
  ),
  mime_type text,
  file_size_bytes bigint
    CHECK (file_size_bytes IS NULL OR file_size_bytes BETWEEN 1 AND 15728640),
  visibility text NOT NULL DEFAULT 'admins_only'
    CHECK (visibility IN ('all_members', 'verified_only', 'leadership', 'finance_only', 'admins_only')),
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_documents_storage_path
  ON public.documents (storage_path)
  WHERE storage_path IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_documents_category_visibility
  ON public.documents (category, visibility);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON public.documents (created_at DESC);

CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. audit_logs (strictly append-only)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (char_length(trim(action)) BETWEEN 3 AND 80),
  target_table text NOT NULL CHECK (char_length(trim(target_table)) BETWEEN 2 AND 64),
  target_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON public.audit_logs (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON public.audit_logs (target_table, target_id);
