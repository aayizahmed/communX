import React from 'react';
import { ROLES } from '../data/roles';
import { usePlatform } from '../context/PlatformContext';
import { useRouter } from '../router/RouterContext';

/**
 * Development-only demonstration role switcher.
 * Strictly switches frontend local state views — no real permissions or security.
 */
export default function RoleSwitcher({ compact = false, redirectOnSwitch = false }) {
  const { activeRoleId, setActiveRoleId } = usePlatform();
  const { path, navigate } = useRouter();

  const handleChange = (e) => {
    const nextId = e.target.value;
    setActiveRoleId(nextId);
    const nextRole = ROLES.find((r) => r.id === nextId);
    if (redirectOnSwitch && nextRole) {
      if (path.startsWith('/admin') && !nextRole.canAccessAdmin) {
        navigate('/dashboard');
      }
    }
  };

  return (
    <label className={`cx-role-switch ${compact ? 'is-compact' : ''}`}>
      <span className="cx-role-switch-label type-label">Demo Role</span>
      <select
        value={activeRoleId}
        onChange={handleChange}
        className="cx-role-switch-select"
        aria-label="Switch demonstration role"
      >
        {ROLES.map((role) => (
          <option key={role.id} value={role.id}>
            {role.label} ({role.tier})
          </option>
        ))}
      </select>
    </label>
  );
}
