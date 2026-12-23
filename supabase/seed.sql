-- ============================================================================
-- communX — Seed Data (Roles Lookup ONLY)
-- ZERO fake members, ZERO fake events, ZERO fake projects, ZERO financials.
-- ============================================================================

INSERT INTO public.roles (
  id, label, tier, description, is_privileged, can_access_admin, sort_order
)
VALUES
  ('super_admin', 'Super Admin', 'administration', 'Full governance, role management, verification, and audit oversight.', true, true, 10),
  ('admin', 'Admin', 'administration', 'Operational administration across members, verification, departments, and communications.', true, true, 20),
  ('membership_manager', 'Membership Manager', 'leadership', 'Reviews membership verification requests and manages member records.', true, true, 30),
  ('finance_manager', 'Finance Manager', 'leadership', 'Scoped access to finance documents and future financial records.', true, true, 40),
  ('department_head', 'Department Head', 'operations', 'Manages assigned department details, members view, and department announcements.', true, true, 50),
  ('project_coordinator', 'Project Coordinator', 'operations', 'Scoped operations workspace prepared for future projects.', true, true, 60),
  ('events_coordinator', 'Events Coordinator', 'operations', 'Scoped operations workspace prepared for future events.', true, true, 70),
  ('communications_manager', 'Communications Manager', 'operations', 'Creates and publishes announcements and manages identity documents.', true, true, 80),
  ('volunteer_coordinator', 'Volunteer Coordinator', 'operations', 'Scoped operations workspace prepared for future volunteering coordination.', true, true, 90),
  ('verified_alumni', 'Verified Alumni', 'community', 'Approved member with access to the opted-in member directory and verified documents.', false, false, 100),
  ('alumni_member', 'Alumni Member', 'community', 'Default registration role while membership verification is pending.', false, false, 110)
ON CONFLICT (id) DO UPDATE SET
  label = EXCLUDED.label,
  tier = EXCLUDED.tier,
  description = EXCLUDED.description,
  is_privileged = EXCLUDED.is_privileged,
  can_access_admin = EXCLUDED.can_access_admin,
  sort_order = EXCLUDED.sort_order;

-- Optional proposed departments (uncomment ONLY if you want them pre-seeded):
-- INSERT INTO public.departments (code, name, description, status)
-- VALUES
--   ('D.01', 'Communications', 'Reserved structure for future identity and public communication.', 'proposed'),
--   ('D.02', 'Community & Outreach', 'Reserved structure for future alumni connection pathways.', 'proposed'),
--   ('D.03', 'Archive & Records', 'Reserved structure for future documentation and continuity.', 'proposed'),
--   ('D.04', 'Finance & Administration', 'Reserved structure for future governance and finance records.', 'proposed')
-- ON CONFLICT (code) DO NOTHING;
