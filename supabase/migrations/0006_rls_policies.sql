-- ============================================================================
-- communX — Migration 0006: Row Level Security (Default-Deny, Least Privilege)
-- Zero anon access to any platform table.
-- Privileged mutations occur strictly via SECURITY DEFINER RPCs.
-- ============================================================================

-- Enable RLS on all 12 tables
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Strip all default anon privileges & sequence access
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

-- Explicitly narrow direct authenticated table grants where RPCs own writes
REVOKE INSERT, UPDATE, DELETE ON public.roles FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.memberships FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.verification_requests FROM authenticated;
REVOKE INSERT, DELETE ON public.notifications FROM authenticated;
REVOKE INSERT, DELETE ON public.user_preferences FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated;
REVOKE INSERT, DELETE ON public.profiles FROM authenticated;

-- ---------- 1. departments ----------
CREATE POLICY departments_select_auth
  ON public.departments FOR SELECT TO authenticated
  USING (true);

CREATE POLICY departments_insert_admin
  ON public.departments FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_above());

CREATE POLICY departments_update_admin_or_head
  ON public.departments FOR UPDATE TO authenticated
  USING (public.is_admin_or_above() OR public.is_department_head_of(id))
  WITH CHECK (public.is_admin_or_above() OR public.is_department_head_of(id));

CREATE POLICY departments_delete_super
  ON public.departments FOR DELETE TO authenticated
  USING (public.has_role('super_admin'));

-- ---------- 2. roles (read-only lookup) ----------
CREATE POLICY roles_select_auth
  ON public.roles FOR SELECT TO authenticated
  USING (true);

-- ---------- 3. profiles (strict PII isolation) ----------
-- Non-self directory browsing goes exclusively through get_directory_profiles().
CREATE POLICY profiles_select_self_or_manager
  ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin', 'admin', 'membership_manager'])
  );

CREATE POLICY profiles_update_self
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ---------- 4. profile_skills ----------
CREATE POLICY profile_skills_select
  ON public.profile_skills FOR SELECT TO authenticated
  USING (
    profile_id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin', 'admin', 'membership_manager'])
  );

CREATE POLICY profile_skills_insert_self
  ON public.profile_skills FOR INSERT TO authenticated
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_skills_update_self
  ON public.profile_skills FOR UPDATE TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_skills_delete_self
  ON public.profile_skills FOR DELETE TO authenticated
  USING (profile_id = auth.uid());

-- ---------- 5. memberships (read-only to clients; writes via RPC) ----------
CREATE POLICY memberships_select_self_or_manager
  ON public.memberships FOR SELECT TO authenticated
  USING (
    profile_id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin', 'admin', 'membership_manager'])
  );

-- ---------- 6. user_roles (read-only to clients; writes via RPC) ----------
CREATE POLICY user_roles_select_self_or_admin
  ON public.user_roles FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin_or_above()
  );

-- ---------- 7. verification_requests (read-only to clients; writes via RPC) ----------
CREATE POLICY verification_requests_select_self_or_manager
  ON public.verification_requests FOR SELECT TO authenticated
  USING (
    profile_id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin', 'admin', 'membership_manager'])
  );

-- ---------- 8. notifications (self read & mark read/dismiss) ----------
CREATE POLICY notifications_select_self
  ON public.notifications FOR SELECT TO authenticated
  USING (recipient_id = auth.uid());

CREATE POLICY notifications_update_self
  ON public.notifications FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

-- ---------- 9. announcements ----------
CREATE POLICY announcements_select
  ON public.announcements FOR SELECT TO authenticated
  USING (
    (
      status = 'published'
      AND (
        audience_scope = 'all_members'
        OR (audience_scope = 'verified_only' AND public.is_verified_member())
        OR (audience_scope = 'leadership' AND public.has_any_role(ARRAY[
          'super_admin', 'admin', 'membership_manager', 'finance_manager',
          'communications_manager', 'department_head'
        ]))
        OR (audience_scope = 'department' AND (
          public.is_department_head_of(target_department_id)
          OR EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.id = auth.uid() AND p.department_id = target_department_id
          )
        ))
      )
    )
    OR author_id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin', 'admin', 'communications_manager'])
  );

CREATE POLICY announcements_insert
  ON public.announcements FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND status = 'draft'
    AND published_at IS NULL
    AND (
      public.has_any_role(ARRAY['super_admin', 'admin', 'communications_manager'])
      OR (
        audience_scope = 'department'
        AND target_department_id IS NOT NULL
        AND public.is_department_head_of(target_department_id)
      )
    )
  );

CREATE POLICY announcements_update
  ON public.announcements FOR UPDATE TO authenticated
  USING (
    public.has_any_role(ARRAY['super_admin', 'admin', 'communications_manager'])
    OR (
      author_id = auth.uid()
      AND status = 'draft'
      AND audience_scope = 'department'
      AND public.is_department_head_of(target_department_id)
    )
  )
  WITH CHECK (
    public.has_any_role(ARRAY['super_admin', 'admin', 'communications_manager'])
    OR (
      author_id = auth.uid()
      AND status = 'draft'
      AND published_at IS NULL
      AND audience_scope = 'department'
      AND public.is_department_head_of(target_department_id)
    )
  );

CREATE POLICY announcements_delete_admin
  ON public.announcements FOR DELETE TO authenticated
  USING (public.is_admin_or_above());

-- ---------- 10. documents ----------
CREATE POLICY documents_select
  ON public.documents FOR SELECT TO authenticated
  USING (
    visibility = 'all_members'
    OR (visibility = 'verified_only' AND public.is_verified_member())
    OR (visibility = 'leadership' AND public.has_any_role(ARRAY[
      'super_admin', 'admin', 'membership_manager', 'finance_manager',
      'communications_manager', 'department_head', 'project_coordinator',
      'events_coordinator', 'volunteer_coordinator'
    ]) AND (
      department_id IS NULL
      OR public.is_admin_or_above()
      OR public.is_department_head_of(department_id)
    ))
    OR (visibility = 'finance_only' AND public.has_any_role(ARRAY[
      'super_admin', 'admin', 'finance_manager'
    ]))
    OR (visibility = 'admins_only' AND public.is_admin_or_above())
  );

CREATE POLICY documents_insert_scoped
  ON public.documents FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND (
      public.is_admin_or_above()
      OR (category = 'membership' AND department_id IS NULL AND visibility <> 'admins_only' AND visibility <> 'finance_only' AND public.has_role('membership_manager'))
      OR (category = 'finance' AND department_id IS NULL AND visibility IN ('finance_only', 'leadership') AND public.has_role('finance_manager'))
      OR (category = 'identity' AND department_id IS NULL AND visibility IN ('all_members', 'verified_only', 'leadership') AND public.has_role('communications_manager'))
      OR (department_id IS NOT NULL AND visibility IN ('leadership', 'verified_only') AND public.is_department_head_of(department_id))
    )
  );

CREATE POLICY documents_update_scoped
  ON public.documents FOR UPDATE TO authenticated
  USING (
    public.is_admin_or_above()
    OR (
      uploaded_by = auth.uid()
      AND (
        (category = 'membership' AND public.has_role('membership_manager'))
        OR (category = 'finance' AND public.has_role('finance_manager'))
        OR (category = 'identity' AND public.has_role('communications_manager'))
        OR (department_id IS NOT NULL AND public.is_department_head_of(department_id))
      )
    )
  )
  WITH CHECK (
    public.is_admin_or_above()
    OR (
      uploaded_by = auth.uid()
      AND (
        (category = 'membership' AND department_id IS NULL AND visibility <> 'admins_only' AND visibility <> 'finance_only' AND public.has_role('membership_manager'))
        OR (category = 'finance' AND department_id IS NULL AND visibility IN ('finance_only', 'leadership') AND public.has_role('finance_manager'))
        OR (category = 'identity' AND department_id IS NULL AND visibility IN ('all_members', 'verified_only', 'leadership') AND public.has_role('communications_manager'))
        OR (department_id IS NOT NULL AND visibility IN ('leadership', 'verified_only') AND public.is_department_head_of(department_id))
      )
    )
  );

CREATE POLICY documents_delete_admin
  ON public.documents FOR DELETE TO authenticated
  USING (public.is_admin_or_above());

-- ---------- 11. user_preferences ----------
CREATE POLICY user_preferences_select_self
  ON public.user_preferences FOR SELECT TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY user_preferences_update_self
  ON public.user_preferences FOR UPDATE TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- ---------- 12. audit_logs (read-only for admins; strictly append-only) ----------
CREATE POLICY audit_logs_select_admin
  ON public.audit_logs FOR SELECT TO authenticated
  USING (public.is_admin_or_above());
