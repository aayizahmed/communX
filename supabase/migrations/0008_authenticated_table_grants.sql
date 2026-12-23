-- ============================================================================
-- communX — Migration 0008: Explicit Least-Privilege Grants for authenticated
-- Strips all default/pre-existing table privileges (including TRUNCATE,
-- REFERENCES, TRIGGER) from PUBLIC, anon, and authenticated on the 12
-- application tables, then re-grants strictly the approved matrix.
-- ============================================================================

REVOKE ALL ON TABLE
  public.departments,
  public.roles,
  public.profiles,
  public.profile_skills,
  public.memberships,
  public.user_roles,
  public.verification_requests,
  public.notifications,
  public.announcements,
  public.documents,
  public.user_preferences,
  public.audit_logs
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- Read-only to authenticated clients (mutations handled by triggers / RPCs)
GRANT SELECT ON
  public.roles,
  public.memberships,
  public.user_roles,
  public.verification_requests,
  public.audit_logs
TO authenticated;

-- Self-updatable tables (rows & immutable columns guarded by RLS + triggers)
GRANT SELECT, UPDATE ON
  public.profiles,
  public.notifications,
  public.user_preferences
TO authenticated;

-- Full CRUD table grants (strictly scoped per role by RLS + guard triggers)
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.departments,
  public.profile_skills,
  public.announcements,
  public.documents
TO authenticated;
