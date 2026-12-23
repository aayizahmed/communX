import React, { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { PLACEHOLDER_DEPARTMENTS, SAMPLE_DIRECTORY } from '../platform/data/mockData';
import { ADMIN_NAV_ITEMS, ROLES } from '../platform/data/roles';
import { usePlatform } from '../platform/context/PlatformContext';
import { useRouter } from '../platform/router/RouterContext';
import PortalShell from '../platform/components/PortalShell';
import EmptyState from '../platform/components/EmptyState';
import RoleSwitcher from '../platform/components/RoleSwitcher';

export default function AdminDashboard({ section = 'overview' }) {
  const {
    activeRole,
    verificationQueue,
    updateVerificationStatus,
    announcements,
    addLocalAnnouncement,
    resetDemoState,
  } = usePlatform();
  const { navigate } = useRouter();

  const [memberSearch, setMemberSearch] = useState('');
  const [memberBatch, setMemberBatch] = useState('All');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annAudience, setAnnAudience] = useState('All Demonstration Roles');
  const [annMsg, setAnnMsg] = useState('');

  // Role-filtered admin navigation (purely visual UI prototype!)
  const allowedNavItems = useMemo(() => {
    if (!activeRole.canAccessAdmin) return [];
    return ADMIN_NAV_ITEMS.filter((item) => activeRole.adminSections.includes(item.id));
  }, [activeRole]);

  const activeSection = allowedNavItems.some((n) => n.id === section)
    ? section
    : allowedNavItems[0]?.id || 'overview';

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return SAMPLE_DIRECTORY.filter((m) => {
      const okQ =
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.profession.toLowerCase().includes(q);
      const okB = memberBatch === 'All' || m.batchYear === memberBatch;
      return okQ && okB;
    });
  }, [memberSearch, memberBatch]);

  const handleSelectSection = (id) => {
    navigate(id === 'overview' ? '/admin' : `/admin/${id}`);
  };

  const handleAnnouncementSubmit = (e) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    addLocalAnnouncement({ title: annTitle, body: annBody, audience: annAudience });
    setAnnTitle('');
    setAnnBody('');
    setAnnMsg('Added as a local draft preview only — nothing has been published or emailed.');
    setTimeout(() => setAnnMsg(''), 4500);
  };

  // If current demonstration role is a Community-tier role (Member / Volunteer / Donor), show clear explanation
  if (!activeRole.canAccessAdmin) {
    return (
      <PortalShell
        mode="admin"
        navItems={[{ id: 'overview', label: 'Role Notice', group: 'Demo Access' }]}
        activeSection="overview"
        onSelectSection={() => {}}
        title="No administrative view for this role"
        subtitle={`Currently previewing as ${activeRole.label} (${activeRole.tier}).`}
      >
        <EmptyState
          eyebrow="Access Notice"
          title={`${activeRole.label} uses the Member Dashboard`}
          description="To inspect the administrative interface prototype, switch to a Leadership, Administration, or Operations demonstration role (such as Super Admin, President, Secretary, or Treasurer)."
          note="Remember: this switcher only changes local UI views. Real permission enforcement will be implemented in the backend phase."
          action={
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <RoleSwitcher />
              <button
                type="button"
                className="cx-btn-primary"
                onClick={() => navigate('/dashboard')}
              >
                Open Member Dashboard
              </button>
            </div>
          }
        />
      </PortalShell>
    );
  }

  const pendingCount = verificationQueue.filter((i) => i.status === 'pending').length;

  const meta = {
    overview: {
      title: 'Administrative Overview',
      subtitle: `Administration workspace scoped for ${activeRole.label}.`,
    },
    members: {
      title: 'Members',
      subtitle: 'Member directory and administration view.',
    },
    verification: {
      title: 'Membership Verification',
      subtitle: 'Review pending alumni verification requests.',
    },
    roles: {
      title: 'Roles & Permissions',
      subtitle: 'Overview of the 11 communX governance and operational roles.',
    },
    departments: {
      title: 'Departments',
      subtitle: 'Proposed department structure awaiting confirmation.',
    },
    projects: {
      title: 'Projects',
      subtitle: 'No projects have been conducted yet.',
    },
    events: {
      title: 'Events',
      subtitle: 'No events have been conducted yet.',
    },
    announcements: {
      title: 'Announcements',
      subtitle: 'Draft and manage community announcements.',
    },
    finance: {
      title: 'Finance',
      subtitle: 'Financial workspace reserved for future operations.',
    },
    reports: {
      title: 'Reports',
      subtitle: 'Reporting workspace reserved for future operations.',
    },
    settings: {
      title: 'Administrative Settings',
      subtitle: 'Workspace configuration and access controls.',
    },
  }[activeSection];

  const batches = ['All', ...Array.from(new Set(SAMPLE_DIRECTORY.map((d) => d.batchYear))).sort()];

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        return (
          <>
            <div className="cx-grid-4">
              <div className="cx-stat">
                <span className="cx-stat-label type-label">Sample Profiles</span>
                <span className="cx-stat-value type-display-sm">{SAMPLE_DIRECTORY.length}</span>
                <span className="cx-stat-meta">Fictional UI data only</span>
              </div>
              <div className="cx-stat">
                <span className="cx-stat-label type-label">Sample Queue</span>
                <span className="cx-stat-value type-display-sm">{pendingCount}</span>
                <span className="cx-stat-meta">Mock pending items</span>
              </div>
              <div className="cx-stat">
                <span className="cx-stat-label type-label">Visible Modules</span>
                <span className="cx-stat-value type-display-sm">{allowedNavItems.length}</span>
                <span className="cx-stat-meta">For {activeRole.shortLabel}</span>
              </div>
              <div className="cx-stat">
                <span className="cx-stat-label type-label">Live Backend Records</span>
                <span className="cx-stat-value type-display-sm">0</span>
                <span className="cx-stat-meta">Frontend phase only</span>
              </div>
            </div>

            <div className="cx-notice-box">
              <strong>Prototype Role Active:</strong> Viewing as <strong>{activeRole.label}</strong>. {activeRole.focusNote} Real security, authentication, and database access controls will be built in the backend phase.
            </div>

            <div className="cx-grid-2">
              <section className="cx-panel">
                <div className="cx-panel-head">
                  <span className="type-label">Modules Visible to {activeRole.shortLabel}</span>
                </div>
                <div className="cx-skill-list">
                  {allowedNavItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="cx-tag cx-tag--sage"
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleSelectSection(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="cx-panel">
                <div className="cx-panel-head">
                  <span className="type-label">Founding-Stage Status</span>
                </div>
                <p className="type-body" style={{ color: 'var(--color-charcoal)' }}>
                  Events, Projects, Finance, and Reports intentionally display empty or placeholder states because communX has not yet conducted programmes or connected real records.
                </p>
              </section>
            </div>
          </>
        );

      case 'members':
        return (
          <>
            <div className="cx-notice-box">
              <strong>Sample Records Only:</strong> These rows represent fictional mock profiles for interface review — not real communX members.
            </div>
            <div className="cx-filter-bar">
              <div className="cx-input-wrap cx-search-input">
                <Search
                  size={16}
                  style={{ position: 'absolute', left: '0.9rem', opacity: 0.5 }}
                />
                <input
                  type="search"
                  placeholder="Search sample members..."
                  className="cx-input"
                  style={{ paddingLeft: '2.5rem' }}
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                />
              </div>
              <select
                className="cx-select cx-filter-select"
                value={memberBatch}
                onChange={(e) => setMemberBatch(e.target.value)}
              >
                {batches.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Batches' : `Batch ${b}`}
                  </option>
                ))}
              </select>
            </div>
            <section className="cx-panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="cx-table-wrap">
                <table className="cx-table">
                  <thead>
                    <tr>
                      <th>Sample ID</th>
                      <th>Name</th>
                      <th>Batch</th>
                      <th>Placeholder Dept.</th>
                      <th>Label</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((m) => (
                      <tr key={m.id}>
                        <td className="type-label">{m.id}</td>
                        <td style={{ fontWeight: 500 }}>{m.fullName}</td>
                        <td>{m.batchYear}</td>
                        <td>{m.department}</td>
                        <td>
                          <span className="cx-tag cx-tag--sage">{m.roleLabel}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        );

      case 'verification':
        return (
          <>
            <div className="cx-notice-box">
              <strong>Simulated Verification Queue:</strong> Clicking actions below updates local React state only. No member record is verified or persisted.
            </div>
            <section className="cx-panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="cx-table-wrap">
                <table className="cx-table">
                  <thead>
                    <tr>
                      <th>Application</th>
                      <th>Batch</th>
                      <th>School</th>
                      <th>Status</th>
                      <th>Demo Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {verificationQueue.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{item.fullName}</div>
                          <div className="type-label" style={{ opacity: 0.65 }}>{item.id}</div>
                        </td>
                        <td>{item.batchYear}</td>
                        <td>{item.education}</td>
                        <td>
                          <span
                            className={`cx-tag ${
                              item.status === 'approved'
                                ? 'cx-tag--forest'
                                : item.status === 'review'
                                ? 'cx-tag--champagne'
                                : 'cx-tag--sage'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="cx-btn-outline cx-btn-sm"
                              onClick={() => updateVerificationStatus(item.id, 'approved')}
                            >
                              <Check size={12} /> Approve
                            </button>
                            <button
                              type="button"
                              className="cx-btn-outline cx-btn-sm"
                              onClick={() => updateVerificationStatus(item.id, 'review')}
                            >
                              Review
                            </button>
                            <button
                              type="button"
                              className="cx-btn-ghost"
                              onClick={() => updateVerificationStatus(item.id, 'pending')}
                            >
                              Reset
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        );

      case 'roles':
        return (
          <>
            <div className="cx-notice-box">
              <strong>Prototype Matrix Only:</strong> Switching roles changes frontend navigation visually. Actual RBAC policies and Row Level Security belong in the backend phase.
            </div>
            <section className="cx-panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="cx-table-wrap">
                <table className="cx-table">
                  <thead>
                    <tr>
                      <th>Role</th>
                      <th>Tier</th>
                      <th>Admin Prototype</th>
                      <th>Visible Scope</th>
                      <th>Preview</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ROLES.map((role) => (
                      <tr key={role.id}>
                        <td style={{ fontWeight: 600 }}>{role.label}</td>
                        <td>{role.tier}</td>
                        <td>
                          <span
                            className={`cx-tag ${role.canAccessAdmin ? 'cx-tag--forest' : ''}`}
                          >
                            {role.canAccessAdmin ? 'Included' : 'Member Only'}
                          </span>
                        </td>
                        <td style={{ color: 'var(--color-charcoal)', maxWidth: '24rem' }}>
                          {role.summary}
                        </td>
                        <td>
                          {activeRole.id === role.id ? (
                            <span className="cx-tag cx-tag--champagne">Active</span>
                          ) : (
                            <RoleQuickButton roleId={role.id} />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        );

      case 'departments':
        return (
          <div className="cx-grid-2">
            {PLACEHOLDER_DEPARTMENTS.map((dept) => (
              <section key={dept.id} className="cx-panel">
                <div className="cx-panel-head">
                  <span className="type-label" style={{ color: 'var(--color-sage)' }}>
                    {dept.code}
                  </span>
                  <span className="cx-tag">{dept.status}</span>
                </div>
                <h3 className="type-display-sm">{dept.name}</h3>
                <p className="type-body" style={{ color: 'var(--color-charcoal)', marginTop: '0.5rem' }}>
                  {dept.description}
                </p>
              </section>
            ))}
          </div>
        );

      case 'projects':
        return (
          <EmptyState
            eyebrow="Admin Module · Empty State"
            title="No projects have been created"
            description="No communX initiatives have been launched yet. Project planning and tracking controls will be connected during the backend phase."
          />
        );

      case 'events':
        return (
          <EmptyState
            eyebrow="Admin Module · Empty State"
            title="No events have been scheduled"
            description="No communX events exist yet. Event creation, RSVP handling, and calendar persistence will be enabled once backend services are connected."
          />
        );

      case 'announcements':
        return (
          <div className="cx-grid-2" style={{ alignItems: 'start' }}>
            <form className="cx-panel" onSubmit={handleAnnouncementSubmit}>
              <div className="cx-panel-head">
                <span className="type-label">Local Draft Composer</span>
                <span className="cx-tag cx-tag--champagne">Does Not Publish</span>
              </div>
              <div className="cx-auth-form">
                <div className="cx-field">
                  <label htmlFor="ann-title" className="cx-field-label">Subject</label>
                  <input
                    id="ann-title"
                    type="text"
                    placeholder="Draft announcement title"
                    className="cx-input"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                  />
                </div>
                <div className="cx-field">
                  <label htmlFor="ann-aud" className="cx-field-label">Target Audience</label>
                  <select
                    id="ann-aud"
                    className="cx-select"
                    value={annAudience}
                    onChange={(e) => setAnnAudience(e.target.value)}
                  >
                    <option>All Demonstration Roles</option>
                    <option>Leadership Roles</option>
                    <option>Alumni Member View</option>
                  </select>
                </div>
                <div className="cx-field">
                  <label htmlFor="ann-body" className="cx-field-label">Message</label>
                  <textarea
                    id="ann-body"
                    rows={4}
                    placeholder="Write a local draft preview..."
                    className="cx-textarea"
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                  />
                </div>
                {annMsg && <div className="cx-notice-box">{annMsg}</div>}
                <button type="submit" className="cx-btn-primary">
                  Save Local Draft
                </button>
              </div>
            </form>

            <section className="cx-panel">
              <div className="cx-panel-head">
                <span className="type-label">Draft Preview List ({announcements.length})</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--rule-light)' }}
                  >
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                      <span className="cx-tag cx-tag--sage">{a.status}</span>
                      <span className="type-caption">{a.audience}</span>
                    </div>
                    <strong style={{ fontWeight: 600 }}>{a.title}</strong>
                    <p className="type-body" style={{ color: 'var(--color-charcoal)', marginTop: '0.3rem' }}>
                      {a.body}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        );

      case 'finance':
        return (
          <EmptyState
            eyebrow="Finance Module · Placeholder"
            title="No financial records are connected"
            description="No accounts, donations, budgets, or transaction histories exist in this frontend prototype. Financial workflows will be developed only after backend infrastructure and governance rules are confirmed."
            note="Displayed exclusively to demonstrate role-based navigation for Treasurer, Finance Officer, and Super Admin views."
          />
        );

      case 'reports':
        return (
          <EmptyState
            eyebrow="Reports Module · Placeholder"
            title="No live reports available yet"
            description="This space is reserved for future institutional reports and exports once real membership and operational data exist."
          />
        );

      case 'settings':
      default:
        return (
          <section className="cx-panel" style={{ maxWidth: '40rem' }}>
            <div className="cx-panel-head">
              <span className="type-label">Prototype Administration Settings</span>
            </div>
            <p className="type-body" style={{ color: 'var(--color-charcoal)', marginBottom: '1.25rem' }}>
              No backend keys, API URLs, or authentication credentials are configured in this phase.
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <RoleSwitcher />
              <button type="button" className="cx-btn-outline" onClick={resetDemoState}>
                Reset Demo Data
              </button>
            </div>
          </section>
        );
    }
  };

  return (
    <PortalShell
      mode="admin"
      navItems={allowedNavItems}
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      title={meta.title}
      subtitle={meta.subtitle}
    >
      {renderContent()}
    </PortalShell>
  );
}

function RoleQuickButton({ roleId }) {
  const { activeRoleId, setActiveRoleId } = usePlatform();
  if (activeRoleId === roleId) return null;
  return (
    <button
      type="button"
      className="cx-btn-outline cx-btn-sm"
      onClick={() => setActiveRoleId(roleId)}
    >
      Preview
    </button>
  );
}
