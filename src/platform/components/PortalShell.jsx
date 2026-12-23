import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  FileText,
  FolderKanban,
  HandHeart,
  IdCard,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PieChart,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { useRouter } from '../router/RouterContext';
import RoleSwitcher from './RoleSwitcher';

const ICON_MAP = {
  overview: LayoutDashboard,
  profile: User,
  membership: IdCard,
  directory: Users,
  members: Users,
  verification: UserCheck,
  roles: ShieldCheck,
  events: Calendar,
  projects: FolderKanban,
  departments: Building2,
  volunteering: HandHeart,
  notifications: Bell,
  announcements: Megaphone,
  documents: FileText,
  finance: Wallet,
  reports: PieChart,
  settings: Settings,
  briefcase: Briefcase,
};

/**
 * Shared responsive dashboard shell for Member & Administrative prototypes.
 */
export default function PortalShell({
  mode = 'member', // 'member' | 'admin'
  navItems,
  activeSection,
  onSelectSection,
  title,
  subtitle,
  children,
}) {
  const { profile, activeRole, unreadCount, logout } = usePlatform();
  const { navigate } = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const grouped = navItems.reduce((acc, item) => {
    const group = item.group || 'Navigation';
    if (!acc[group]) acc[group] = [];
    acc[group].push(item);
    return acc;
  }, {});

  const handleSelect = (id) => {
    setSidebarOpen(false);
    onSelectSection?.(id);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className={`cx-portal ${mode === 'admin' ? 'is-admin' : 'is-member'}`}>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="cx-portal-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Editorial Forest Ink Sidebar */}
      <aside
        className={`cx-portal-sidebar ${sidebarOpen ? 'is-open' : ''}`}
        aria-label={mode === 'admin' ? 'Administrative navigation' : 'Member navigation'}
      >
        <div className="cx-portal-brand-row">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="cx-portal-brand"
            aria-label="Return to communX public website"
          >
            <span className="cx-portal-brand-dot" aria-hidden="true" />
            <span>communX</span>
          </button>
          <button
            type="button"
            className="cx-portal-close-mobile"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} strokeWidth={1.6} />
          </button>
        </div>

        <div className="cx-portal-mode-switch">
          <button
            type="button"
            className={`cx-mode-pill type-label ${mode === 'member' ? 'is-active' : ''}`}
            onClick={() => {
              setSidebarOpen(false);
              navigate('/dashboard');
            }}
          >
            Member
          </button>
          <button
            type="button"
            className={`cx-mode-pill type-label ${mode === 'admin' ? 'is-active' : ''}`}
            onClick={() => {
              setSidebarOpen(false);
              navigate('/admin');
            }}
          >
            Admin Demo
          </button>
        </div>

        <nav className="cx-portal-nav">
          {Object.entries(grouped).map(([group, items]) => (
            <div key={group} className="cx-portal-nav-group">
              <span className="cx-portal-nav-group-label type-label">{group}</span>
              {items.map((item) => {
                const Icon = ICON_MAP[item.id] || LayoutDashboard;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`cx-portal-nav-item ${isActive ? 'is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                    <span>{item.label}</span>
                    {item.id === 'notifications' && unreadCount > 0 && (
                      <span className="cx-portal-badge">{unreadCount}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="cx-portal-sidebar-foot">
          <div className="cx-portal-user-chip">
            <span className="cx-portal-avatar-sm" aria-hidden="true">
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="" />
              ) : (
                profile.initials
              )}
            </span>
            <div className="cx-portal-user-meta">
              <span className="cx-portal-user-name">{profile.fullName}</span>
              <span className="cx-portal-user-role type-label">{activeRole.shortLabel}</span>
            </div>
          </div>

          <div className="cx-portal-foot-actions">
            <button
              type="button"
              className="cx-portal-foot-link type-label"
              onClick={() => navigate('/')}
            >
              <ArrowLeft size={13} strokeWidth={1.7} />
              <span>Public Site</span>
            </button>
            <button
              type="button"
              className="cx-portal-foot-link type-label"
              onClick={handleLogout}
            >
              <LogOut size={13} strokeWidth={1.7} />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="cx-portal-main">
        {/* Clear Demo Notice Strip */}
        <div className="cx-demo-strip">
          <div className="cx-demo-strip-left">
            <span className="cx-demo-dot" aria-hidden="true" />
            <span className="type-label">
              communX · Founding Stage
            </span>
          </div>
          <RoleSwitcher compact />
        </div>

        {/* Workspace Header */}
        <header className="cx-portal-header">
          <div className="cx-portal-header-left">
            <button
              type="button"
              className="cx-portal-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
            >
              <Menu size={20} strokeWidth={1.6} />
            </button>
            <div>
              <h1 className="type-display-md cx-portal-title">{title}</h1>
              {subtitle && <p className="type-body cx-portal-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="cx-portal-header-right">
            <span className="cx-role-pill type-label">
              {mode === 'admin' ? 'Administration' : 'Member Portal'} · {activeRole.shortLabel}
            </span>
          </div>
        </header>

        <main className="cx-portal-content">{children}</main>
      </div>
    </div>
  );
}
