import React, { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Search, Trash2, Upload, X } from 'lucide-react';
import {
  AVATAR_PRESETS,
  PLACEHOLDER_DEPARTMENTS,
  PLACEHOLDER_DOCUMENTS,
  SAMPLE_DIRECTORY,
} from '../platform/data/mockData';
import { MEMBER_NAV_ITEMS } from '../platform/data/roles';
import { computeProfileCompletion } from '../platform/utils/validation';
import { usePlatform } from '../platform/context/PlatformContext';
import { useRouter } from '../platform/router/RouterContext';
import PortalShell from '../platform/components/PortalShell';
import EmptyState from '../platform/components/EmptyState';

function getAvatarTone(id) {
  return AVATAR_PRESETS.find((p) => p.id === id) || AVATAR_PRESETS[0];
}

export default function MemberDashboard({ section = 'overview' }) {
  const {
    profile,
    updateProfile,
    activeRole,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    preferences,
    togglePreference,
    resetDemoState,
    logout,
  } = usePlatform();
  const { navigate } = useRouter();

  const activeSection = MEMBER_NAV_ITEMS.some((n) => n.id === section) ? section : 'overview';

  // Local interactive states for Member Dashboard modules
  const [skillDraft, setSkillDraft] = useState('');
  const [profileSavedMsg, setProfileSavedMsg] = useState('');
  const [dirSearch, setDirSearch] = useState('');
  const [dirDept, setDirDept] = useState('All');
  const [dirBatch, setDirBatch] = useState('All');
  const [selectedSample, setSelectedSample] = useState(null);
  const [notifFilter, setNotifFilter] = useState('all');
  const [docCategory, setDocCategory] = useState('All');

  const completion = useMemo(() => computeProfileCompletion(profile), [profile]);
  const avatarTone = getAvatarTone(profile.avatarPreset);

  const filteredDirectory = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return SAMPLE_DIRECTORY.filter((item) => {
      const matchesQ =
        !q ||
        item.fullName.toLowerCase().includes(q) ||
        item.profession.toLowerCase().includes(q) ||
        item.skills.some((s) => s.toLowerCase().includes(q));
      const matchesDept = dirDept === 'All' || item.department === dirDept;
      const matchesBatch = dirBatch === 'All' || item.batchYear === dirBatch;
      return matchesQ && matchesDept && matchesBatch;
    });
  }, [dirSearch, dirDept, dirBatch]);

  const filteredNotifs = useMemo(
    () => (notifFilter === 'unread' ? notifications.filter((n) => !n.read) : notifications),
    [notifications, notifFilter]
  );

  const filteredDocs = useMemo(
    () =>
      docCategory === 'All'
        ? PLACEHOLDER_DOCUMENTS
        : PLACEHOLDER_DOCUMENTS.filter((d) => d.category === docCategory),
    [docCategory]
  );

  const batches = ['All', ...Array.from(new Set(SAMPLE_DIRECTORY.map((d) => d.batchYear))).sort()];
  const deptNames = ['All', ...Array.from(new Set(SAMPLE_DIRECTORY.map((d) => d.department)))];
  const docCategories = ['All', ...Array.from(new Set(PLACEHOLDER_DOCUMENTS.map((d) => d.category)))];

  const handleSelectSection = (id) => {
    navigate(id === 'overview' ? '/dashboard' : `/dashboard/${id}`);
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateProfile({ avatarUrl: reader.result });
      setProfileSavedMsg('Preview image loaded locally (not uploaded to any server).');
    };
    reader.readAsDataURL(file);
  };

  const handleAddSkill = () => {
    const clean = skillDraft.trim();
    if (!clean || profile.skills.includes(clean)) return;
    updateProfile({ skills: [...profile.skills, clean] });
    setSkillDraft('');
  };

  const handleRemoveSkill = (skill) => {
    updateProfile({ skills: profile.skills.filter((s) => s !== skill) });
  };

  const handleProfileSave = (e) => {
    e.preventDefault();
    setProfileSavedMsg(
      'Updated in local browser memory only. Reloading the page resets demonstration data.'
    );
    setTimeout(() => setProfileSavedMsg(''), 4500);
  };

  const meta = {
    overview: {
      title: profile.fullName || 'Member Overview',
      subtitle: 'Your membership status, profile summary, and recent updates.',
    },
    profile: {
      title: 'My Profile',
      subtitle: 'Manage your personal, educational, and professional details.',
    },
    membership: {
      title: 'My Membership',
      subtitle: 'Membership record and verification status.',
    },
    directory: {
      title: 'Member Directory',
      subtitle: 'Directory layout populated with sample profiles for preview.',
    },
    events: {
      title: 'Events',
      subtitle: 'Upcoming space for future communX gatherings.',
    },
    projects: {
      title: 'Projects & Initiatives',
      subtitle: 'Upcoming space for future community initiatives.',
    },
    departments: {
      title: 'Departments',
      subtitle: 'Proposed organisational structure awaiting confirmation.',
    },
    volunteering: {
      title: 'Volunteering',
      subtitle: 'Participation preferences for future community involvement.',
    },
    notifications: {
      title: 'Notifications',
      subtitle: 'Updates regarding your account and membership.',
    },
    documents: {
      title: 'Documents',
      subtitle: 'Repository structure reserved for shared organisational records.',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Account preferences and session controls.',
    },
  }[activeSection];

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        return (
          <>
            <div className="cx-grid-4">
              <div className="cx-stat">
                <span className="cx-stat-label type-label">Membership Status</span>
                <span className="cx-stat-value type-display-sm">Founding Stage</span>
                <span className="cx-stat-meta">Sample preview label</span>
              </div>
              <div className="cx-stat">
                <span className="cx-stat-label type-label">Active Demo Role</span>
                <span className="cx-stat-value type-display-sm">{activeRole.shortLabel}</span>
                <span className="cx-stat-meta">{activeRole.tier} tier (UI only)</span>
              </div>
              <div className="cx-stat">
                <span className="cx-stat-label type-label">Profile Completion</span>
                <span className="cx-stat-value type-display-sm">{completion}%</span>
                <div className="cx-progress" aria-label={`Profile completion ${completion}%`}>
                  <div className="cx-progress-fill" style={{ width: `${completion}%` }} />
                </div>
              </div>
              <div className="cx-stat">
                <span className="cx-stat-label type-label">Sample Unread</span>
                <span className="cx-stat-value type-display-sm">{unreadCount}</span>
                <span className="cx-stat-meta">Demo notifications only</span>
              </div>
            </div>

            <div className="cx-grid-2">
              <section className="cx-panel">
                <div className="cx-panel-head">
                  <span className="type-label">Temporary Profile Summary</span>
                  <button
                    type="button"
                    className="cx-btn-ghost"
                    onClick={() => handleSelectSection('profile')}
                  >
                    Edit Profile →
                  </button>
                </div>
                <div className="cx-avatar-controls">
                  <div
                    className="cx-avatar-lg"
                    style={{ backgroundColor: avatarTone.bg, color: avatarTone.fg }}
                  >
                    {profile.avatarUrl ? (
                      <img src={profile.avatarUrl} alt={profile.fullName} />
                    ) : (
                      profile.initials
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    <h2 className="type-display-sm">{profile.fullName}</h2>
                    <span className="type-body" style={{ color: 'var(--color-charcoal)' }}>
                      {profile.email}
                    </span>
                    <span className="cx-tag cx-tag--sage" style={{ alignSelf: 'flex-start', marginTop: '0.35rem' }}>
                      {profile.batchYear ? `Batch ${profile.batchYear} (Sample)` : 'Batch Pending'}
                    </span>
                  </div>
                </div>
                <p className="type-body" style={{ marginTop: '1.25rem', color: 'var(--color-charcoal)' }}>
                  {profile.bio}
                </p>
              </section>

              <section className="cx-panel">
                <div className="cx-panel-head">
                  <span className="type-label">Sample Notifications</span>
                  <button
                    type="button"
                    className="cx-btn-ghost"
                    onClick={() => handleSelectSection('notifications')}
                  >
                    View All →
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--rule-light)' }}>
                  {notifications.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      className={`cx-notif-item ${!n.read ? 'is-unread' : ''}`}
                      style={{ paddingInline: '0.85rem' }}
                    >
                      <div className="cx-notif-body">
                        <span className="type-label" style={{ color: 'var(--color-sage)' }}>
                          {n.type}
                        </span>
                        <strong style={{ fontWeight: 500, fontSize: '0.92rem' }}>{n.title}</strong>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          className="cx-btn-ghost"
                          onClick={() => markNotificationRead(n.id)}
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="cx-notice-box">
              <strong>Role View Note:</strong> {activeRole.focusNote} Switch roles anytime using the <strong>Demo Role</strong> selector in the top bar.
            </div>
          </>
        );

      case 'profile':
        return (
          <form className="cx-panel" onSubmit={handleProfileSave}>
            <div className="cx-panel-head">
              <span className="type-label">Editable Local Profile (Demo Only)</span>
              <span className="cx-tag cx-tag--champagne">Completion: {completion}%</span>
            </div>

            <div className="cx-avatar-controls" style={{ marginBottom: '2rem' }}>
              <div
                className="cx-avatar-lg"
                style={{ backgroundColor: avatarTone.bg, color: avatarTone.fg }}
              >
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={profile.fullName} />
                ) : (
                  profile.initials
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div className="cx-swatch-row">
                  {AVATAR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`cx-swatch ${profile.avatarPreset === preset.id && !profile.avatarUrl ? 'is-active' : ''}`}
                      style={{ backgroundColor: preset.bg }}
                      title={preset.label}
                      aria-label={`Use ${preset.label} avatar colour`}
                      onClick={() => updateProfile({ avatarPreset: preset.id, avatarUrl: null })}
                    />
                  ))}
                  <label className="cx-btn-outline cx-btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={13} />
                    <span>Preview Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                <span className="cx-field-hint">
                  Uploaded photos are previewed locally in browser memory only.
                </span>
              </div>
            </div>

            <div className="cx-grid-2" style={{ marginBottom: '1.25rem' }}>
              <div className="cx-field">
                <label htmlFor="prof-name" className="cx-field-label">Full Name</label>
                <input
                  id="prof-name"
                  type="text"
                  className="cx-input"
                  value={profile.fullName}
                  onChange={(e) => updateProfile({ fullName: e.target.value })}
                />
              </div>
              <div className="cx-field">
                <label htmlFor="prof-email" className="cx-field-label">Email Address</label>
                <input
                  id="prof-email"
                  type="email"
                  className="cx-input"
                  value={profile.email}
                  onChange={(e) => updateProfile({ email: e.target.value })}
                />
              </div>
              <div className="cx-field">
                <label htmlFor="prof-edu" className="cx-field-label">Educational Background</label>
                <input
                  id="prof-edu"
                  type="text"
                  className="cx-input"
                  value={profile.education}
                  onChange={(e) => updateProfile({ education: e.target.value })}
                />
              </div>
              <div className="cx-field">
                <label htmlFor="prof-batch" className="cx-field-label">Batch Year</label>
                <input
                  id="prof-batch"
                  type="text"
                  className="cx-input"
                  value={profile.batchYear}
                  onChange={(e) => updateProfile({ batchYear: e.target.value })}
                />
              </div>
              <div className="cx-field">
                <label htmlFor="prof-phone" className="cx-field-label">Contact Number</label>
                <input
                  id="prof-phone"
                  type="tel"
                  className="cx-input"
                  value={profile.phone}
                  onChange={(e) => updateProfile({ phone: e.target.value })}
                />
              </div>
              <div className="cx-field">
                <label htmlFor="prof-profession" className="cx-field-label">Professional Information</label>
                <input
                  id="prof-profession"
                  type="text"
                  className="cx-input"
                  value={profile.profession}
                  onChange={(e) => updateProfile({ profession: e.target.value })}
                />
              </div>
              <div className="cx-field">
                <label htmlFor="prof-org" className="cx-field-label">Organisation</label>
                <input
                  id="prof-org"
                  type="text"
                  className="cx-input"
                  value={profile.organisation}
                  onChange={(e) => updateProfile({ organisation: e.target.value })}
                />
              </div>
              <div className="cx-field">
                <label htmlFor="prof-location" className="cx-field-label">Location</label>
                <input
                  id="prof-location"
                  type="text"
                  className="cx-input"
                  value={profile.location}
                  onChange={(e) => updateProfile({ location: e.target.value })}
                />
              </div>
            </div>

            <div className="cx-field" style={{ marginBottom: '1.25rem' }}>
              <label htmlFor="prof-bio" className="cx-field-label">Short Introduction</label>
              <textarea
                id="prof-bio"
                rows={3}
                className="cx-textarea"
                value={profile.bio}
                onChange={(e) => updateProfile({ bio: e.target.value })}
              />
            </div>

            <div className="cx-field" style={{ marginBottom: '1.75rem' }}>
              <span className="cx-field-label">Skills & Interests</span>
              <div className="cx-skill-list">
                {profile.skills.map((skill) => (
                  <span key={skill} className="cx-skill-chip">
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Add a skill or interest"
                  className="cx-input"
                  style={{ maxWidth: '18rem' }}
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                />
                <button type="button" onClick={handleAddSkill} className="cx-btn-outline">
                  <Plus size={14} />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {profileSavedMsg && (
              <div className="cx-notice-box" role="status" style={{ marginBottom: '1.25rem' }}>
                {profileSavedMsg}
              </div>
            )}

            <button type="submit" className="cx-btn-primary">
              <Check size={15} />
              <span>Save Demo Profile Locally</span>
            </button>
          </form>
        );

      case 'membership':
        return (
          <div className="cx-grid-2" style={{ alignItems: 'start' }}>
            <div className="cx-member-card">
              <div className="cx-member-card-top">
                <span className="cx-member-card-mark">communX</span>
                <span className="cx-member-card-sample type-label">Sample Card</span>
              </div>

              <div className="cx-member-card-mid">
                <span className="type-label" style={{ color: 'rgba(246,245,240,0.62)' }}>
                  Member Name (Demo)
                </span>
                <span className="type-display-md" style={{ color: 'var(--color-ivory)' }}>
                  {profile.fullName}
                </span>
                <span className="type-serif-accent" style={{ color: 'var(--color-champagne)' }}>
                  Connected by community. United by purpose.
                </span>
              </div>

              <div className="cx-member-card-meta">
                <div>
                  <span className="cx-member-card-key type-label">Reference ID</span>
                  <span style={{ fontSize: '0.84rem' }}>{profile.id}</span>
                </div>
                <div>
                  <span className="cx-member-card-key type-label">Demo Role</span>
                  <span style={{ fontSize: '0.84rem' }}>{activeRole.shortLabel}</span>
                </div>
                <div>
                  <span className="cx-member-card-key type-label">Batch</span>
                  <span style={{ fontSize: '0.84rem' }}>{profile.batchYear || '—'}</span>
                </div>
              </div>
            </div>

            <section className="cx-panel">
              <div className="cx-panel-head">
                <span className="type-label">Membership Details (Placeholder)</span>
                <span className="cx-tag cx-tag--champagne">Unverified Demo</span>
              </div>
              <div className="cx-toggle-row">
                <span className="type-label">Membership Status</span>
                <span className="type-body">{profile.membershipStatus}</span>
              </div>
              <div className="cx-toggle-row">
                <span className="type-label">Verification Status</span>
                <span className="type-body">{profile.verificationStatus}</span>
              </div>
              <div className="cx-toggle-row">
                <span className="type-label">School Background</span>
                <span className="type-body">{profile.education}</span>
              </div>
              <div className="cx-toggle-row" style={{ borderBottom: 'none' }}>
                <span className="type-label">Session Record</span>
                <span className="type-body">{profile.joinedLabel}</span>
              </div>
              <div className="cx-notice-box" style={{ marginTop: '1rem' }}>
                This membership card is a visual prototype using sample fields. Official member IDs and verification workflows will be issued only after backend implementation.
              </div>
            </section>
          </div>
        );

      case 'directory':
        return (
          <>
            <div className="cx-notice-box">
              <strong>Fictional Sample Data:</strong> Every entry below is an invented demonstration profile created solely to test search and filtering. These are not real communX members.
            </div>

            <div className="cx-filter-bar">
              <div className="cx-input-wrap cx-search-input">
                <Search
                  size={16}
                  style={{ position: 'absolute', left: '0.9rem', opacity: 0.5 }}
                />
                <input
                  type="search"
                  placeholder="Search sample name, skill, or profession..."
                  className="cx-input"
                  style={{ paddingLeft: '2.5rem' }}
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                />
              </div>

              <select
                className="cx-select cx-filter-select"
                value={dirDept}
                onChange={(e) => setDirDept(e.target.value)}
                aria-label="Filter by placeholder department"
              >
                {deptNames.map((d) => (
                  <option key={d} value={d}>
                    {d === 'All' ? 'All Departments' : d}
                  </option>
                ))}
              </select>

              <select
                className="cx-select cx-filter-select"
                value={dirBatch}
                onChange={(e) => setDirBatch(e.target.value)}
                aria-label="Filter by batch year"
              >
                {batches.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Batches' : `Batch ${b}`}
                  </option>
                ))}
              </select>
            </div>

            {filteredDirectory.length ? (
              <div className="cx-grid-3">
                {filteredDirectory.map((person) => {
                  const tone = getAvatarTone(person.tone);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      className="cx-dir-card"
                      onClick={() => setSelectedSample(person)}
                    >
                      <div className="cx-dir-card-head">
                        <span
                          className="cx-portal-avatar-sm"
                          style={{
                            backgroundColor: tone.bg,
                            color: tone.fg,
                            width: '2.65rem',
                            height: '2.65rem',
                          }}
                        >
                          {person.initials}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>
                            {person.fullName}
                          </div>
                          <div className="type-caption" style={{ color: 'var(--color-charcoal)' }}>
                            Batch {person.batchYear} · {person.department}
                          </div>
                        </div>
                      </div>
                      <p className="type-caption" style={{ color: 'var(--color-charcoal)' }}>
                        {person.profession}
                      </p>
                      <div className="cx-skill-list">
                        {person.skills.map((s) => (
                          <span key={s} className="cx-tag cx-tag--sage">
                            {s}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                eyebrow="No Matches"
                title="No sample profiles matched your filter"
                description="Try clearing your search query or choosing a different placeholder department or batch year."
                action={
                  <button
                    type="button"
                    className="cx-btn-outline"
                    onClick={() => {
                      setDirSearch('');
                      setDirDept('All');
                      setDirBatch('All');
                    }}
                  >
                    Clear Filters
                  </button>
                }
              />
            )}

            {selectedSample && (
              <section className="cx-panel" role="dialog" aria-label="Sample profile preview">
                <div className="cx-panel-head">
                  <span className="type-label">Sample Profile Detail · {selectedSample.id}</span>
                  <button
                    type="button"
                    className="cx-btn-ghost"
                    onClick={() => setSelectedSample(null)}
                  >
                    Close <X size={14} />
                  </button>
                </div>
                <h3 className="type-display-sm">{selectedSample.fullName}</h3>
                <p className="type-body" style={{ color: 'var(--color-charcoal)', marginTop: '0.4rem' }}>
                  {selectedSample.profession} · Batch {selectedSample.batchYear} · {selectedSample.department}
                </p>
                <p className="type-caption" style={{ marginTop: '0.85rem', opacity: 0.72 }}>
                  Fictional sample entry for interface demonstration only. Direct messaging and connection requests will be considered during backend development.
                </p>
              </section>
            )}
          </>
        );

      case 'events':
        return (
          <EmptyState
            eyebrow="Founding Stage"
            title="No events have been conducted or scheduled yet"
            description="communX is currently being established from the beginning. This module holds the structural space where future gatherings and confirmed announcements will appear once supplied."
            note="No fictional events or past milestones are displayed."
          />
        );

      case 'projects':
        return (
          <EmptyState
            eyebrow="Founding Stage"
            title="No projects or initiatives listed yet"
            description="No programmes or community projects have been launched or completed. Future initiatives confirmed by communX will populate this layout."
            note="Reserved module ready for future backend integration."
          />
        );

      case 'departments':
        return (
          <>
            <div className="cx-notice-box">
              <strong>Placeholder Structure:</strong> The departments below are proposed organisational slots for visual layout only and remain subject to confirmation.
            </div>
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
                  <p className="type-body" style={{ color: 'var(--color-charcoal)', marginTop: '0.6rem' }}>
                    {dept.description}
                  </p>
                </section>
              ))}
            </div>
          </>
        );

      case 'volunteering':
        return (
          <div className="cx-grid-2" style={{ alignItems: 'start' }}>
            <section className="cx-panel">
              <div className="cx-panel-head">
                <span className="type-label">Local Interest Preference</span>
                <span className="cx-tag cx-tag--sage">
                  {profile.volunteerInterest ? 'Interested (Demo)' : 'Not Selected'}
                </span>
              </div>
              <div className="cx-toggle-row" style={{ borderBottom: 'none' }}>
                <div>
                  <div style={{ fontWeight: 500 }}>Signal future volunteering interest</div>
                  <div className="type-caption" style={{ color: 'var(--color-charcoal)' }}>
                    Stored temporarily in this browser session only.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.volunteerInterest}
                  className={`cx-toggle ${profile.volunteerInterest ? 'is-on' : ''}`}
                  onClick={() => updateProfile({ volunteerInterest: !profile.volunteerInterest })}
                />
              </div>
            </section>

            <EmptyState
              eyebrow="Active Assignments"
              title="No volunteering opportunities posted yet"
              description="As communX has not yet launched activities or programmes, there are no active volunteering roles or sign-ups."
            />
          </div>
        );

      case 'notifications':
        return (
          <section className="cx-panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div
              className="cx-panel-head"
              style={{ padding: '1.15rem 1.35rem', marginBottom: 0 }}
            >
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className={`cx-btn-sm ${notifFilter === 'all' ? 'cx-btn-primary' : 'cx-btn-outline'}`}
                  onClick={() => setNotifFilter('all')}
                >
                  All ({notifications.length})
                </button>
                <button
                  type="button"
                  className={`cx-btn-sm ${notifFilter === 'unread' ? 'cx-btn-primary' : 'cx-btn-outline'}`}
                  onClick={() => setNotifFilter('unread')}
                >
                  Unread ({unreadCount})
                </button>
              </div>
              <button
                type="button"
                className="cx-btn-ghost"
                onClick={markAllNotificationsRead}
              >
                Mark all read
              </button>
            </div>

            {filteredNotifs.length ? (
              filteredNotifs.map((n) => (
                <div key={n.id} className={`cx-notif-item ${!n.read ? 'is-unread' : ''}`}>
                  <div className="cx-notif-body">
                    <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                      <span className="cx-tag cx-tag--sage">{n.type}</span>
                      <span className="type-caption" style={{ opacity: 0.7 }}>
                        {n.time}
                      </span>
                    </div>
                    <strong style={{ fontWeight: 600, fontSize: '0.96rem' }}>{n.title}</strong>
                    <p className="type-body" style={{ color: 'var(--color-charcoal)' }}>
                      {n.message}
                    </p>
                  </div>
                  <div className="cx-notif-actions">
                    {!n.read && (
                      <button
                        type="button"
                        className="cx-btn-outline cx-btn-sm"
                        onClick={() => markNotificationRead(n.id)}
                      >
                        Read
                      </button>
                    )}
                    <button
                      type="button"
                      className="cx-btn-ghost"
                      aria-label="Dismiss notification"
                      onClick={() => dismissNotification(n.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ padding: '2rem 1.35rem' }}>
                <p className="type-body" style={{ color: 'var(--color-charcoal)' }}>
                  No notifications in this view.
                </p>
              </div>
            )}
          </section>
        );

      case 'documents':
        return (
          <>
            <div className="cx-notice-box">
              <strong>Placeholder Library:</strong> No documents are currently stored, uploaded, or downloadable in this frontend prototype.
            </div>
            <div className="cx-filter-bar">
              {docCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cx-btn-sm ${docCategory === cat ? 'cx-btn-primary' : 'cx-btn-outline'}`}
                  onClick={() => setDocCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <section className="cx-panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="cx-table-wrap">
                <table className="cx-table">
                  <thead>
                    <tr>
                      <th>Document Slot</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Storage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocs.map((doc) => (
                      <tr key={doc.id}>
                        <td style={{ fontWeight: 500 }}>{doc.title}</td>
                        <td>
                          <span className="cx-tag">{doc.category}</span>
                        </td>
                        <td>{doc.status}</td>
                        <td style={{ color: 'var(--color-charcoal)', opacity: 0.75 }}>
                          {doc.meta}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        );

      case 'settings':
      default:
        return (
          <div className="cx-grid-2" style={{ alignItems: 'start' }}>
            <section className="cx-panel">
              <div className="cx-panel-head">
                <span className="type-label">Local Interface Preferences</span>
              </div>
              {[
                ['emailDigest', 'Summary email preference (UI preview)'],
                ['communityUpdates', 'Founding-stage update alerts (UI preview)'],
                ['directoryVisibility', 'Show sample profile in directory (UI preview)'],
              ].map(([key, label]) => (
                <div key={key} className="cx-toggle-row">
                  <span>{label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(preferences[key])}
                    className={`cx-toggle ${preferences[key] ? 'is-on' : ''}`}
                    onClick={() => togglePreference(key)}
                  />
                </div>
              ))}
            </section>

            <section className="cx-panel">
              <div className="cx-panel-head">
                <span className="type-label">Session Controls</span>
              </div>
              <p className="type-body" style={{ color: 'var(--color-charcoal)', marginBottom: '1.25rem' }}>
                Reset temporary profile edits, notifications, and role state back to initial demonstration defaults, or return to the public communX website.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="button" className="cx-btn-outline" onClick={resetDemoState}>
                  <RotateCcw size={14} />
                  <span>Reset Demo State</span>
                </button>
                <button
                  type="button"
                  className="cx-btn-primary"
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                >
                  Log Out to Public Site
                </button>
              </div>
            </section>
          </div>
        );
    }
  };

  return (
    <PortalShell
      mode="member"
      navItems={MEMBER_NAV_ITEMS}
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      title={meta.title}
      subtitle={meta.subtitle}
    >
      {renderContent()}
    </PortalShell>
  );
}
