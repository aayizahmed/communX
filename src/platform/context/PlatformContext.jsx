import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_USER_PROFILE,
  INITIAL_VERIFICATION_QUEUE,
} from '../data/mockData';
import { getRoleById } from '../data/roles';
import {
  getCurrentSession,
  requestPasswordReset,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  subscribeToAuthChanges,
} from '../services/authService';
import { fetchOwnProfile } from '../services/profileService';
import { fetchOwnMembershipAndRoles } from '../services/membershipService';

const PlatformContext = createContext(null);

function makeInitials(name) {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'CX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function pickPrimaryRoleId(roleRows) {
  if (!Array.isArray(roleRows) || roleRows.length === 0) return 'alumni_member';
  const adminRow = roleRows.find((r) => r.roles?.can_access_admin);
  if (adminRow?.role_id) return adminRow.role_id;
  const verifiedRow = roleRows.find((r) => r.role_id === 'verified_alumni');
  if (verifiedRow) return 'verified_alumni';
  return roleRows[0].role_id || 'alumni_member';
}

function mapSupabaseToProfile(user, profileData, skillsData, membershipData) {
  const fullName =
    profileData?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Member';

  return {
    ...INITIAL_USER_PROFILE,
    id: user?.id || profileData?.id || '',
    fullName,
    initials: profileData?.initials || makeInitials(fullName),
    email: profileData?.email || user?.email || '',
    phone: profileData?.phone || '',
    education: profileData?.education || '',
    batchYear: profileData?.batch_year ? String(profileData.batch_year) : '',
    profession: profileData?.profession || '',
    organisation: profileData?.organisation || '',
    location: profileData?.location || '',
    bio: profileData?.bio || '',
    skills: Array.isArray(skillsData) ? skillsData.map((s) => s.skill) : [],
    avatarPath: profileData?.avatar_path || null,
    avatarPreset: profileData?.avatar_preset || 'forest',
    profileTheme: profileData?.profile_theme || 'forest',
    volunteerInterest: Boolean(profileData?.volunteer_interest),
    memberId: membershipData?.member_code || 'Pending Assignment',
    membershipStatus: membershipData?.membership_status || 'pending',
    verificationStatus: membershipData?.verification_status || 'pending',
    joinedLabel: profileData?.created_at
      ? new Date(profileData.created_at).toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
        })
      : 'Founding Stage',
  };
}

/**
 * Platform state backed by real Supabase Auth session & user profile/roles.
 */
export function PlatformProvider({ children }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [userRoles, setUserRoles] = useState([]);
  const [membership, setMembership] = useState(null);
  const [activeRoleId, setActiveRoleId] = useState('alumni_member');
  const [profile, setProfile] = useState(INITIAL_USER_PROFILE);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [verificationQueue, setVerificationQueue] = useState(INITIAL_VERIFICATION_QUEUE);
  const [announcements, setAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
  const [preferences, setPreferences] = useState({
    emailDigest: true,
    communityUpdates: true,
    directoryVisibility: false,
    compactTables: false,
  });

  const isAuthenticated = Boolean(session?.user);

  const canAccessAdmin = useMemo(
    () => userRoles.some((r) => Boolean(r.roles?.can_access_admin)),
    [userRoles]
  );

  const activeRole = useMemo(() => getRoleById(activeRoleId), [activeRoleId]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const clearAuthState = useCallback(() => {
    setSession(null);
    setUserRoles([]);
    setMembership(null);
    setActiveRoleId('alumni_member');
    setProfile(INITIAL_USER_PROFILE);
  }, []);

  const hydrateAuthenticatedUser = useCallback(async (authUser) => {
    if (!authUser?.id) return { canAccessAdmin: false };

    // Immediately reflect basic auth identity so UI never shows stale data
    setProfile((prev) => ({
      ...prev,
      id: authUser.id,
      email: authUser.email || prev.email,
      fullName: authUser.user_metadata?.full_name || prev.fullName,
      initials: makeInitials(authUser.user_metadata?.full_name || authUser.email),
    }));

    try {
      const [profileBundle, membershipBundle] = await Promise.all([
        fetchOwnProfile(authUser.id),
        fetchOwnMembershipAndRoles(authUser.id),
      ]);

      const roles = membershipBundle?.roles || [];
      const primaryRoleId = pickPrimaryRoleId(roles);
      const adminAllowed = roles.some((r) => Boolean(r.roles?.can_access_admin));

      setUserRoles(roles);
      setMembership(membershipBundle?.membership || null);
      setActiveRoleId(primaryRoleId);
      setProfile(
        mapSupabaseToProfile(
          authUser,
          profileBundle?.profile,
          profileBundle?.skills,
          membershipBundle?.membership
        )
      );

      if (profileBundle?.preferences) {
        setPreferences({
          emailDigest: Boolean(profileBundle.preferences.email_digest),
          communityUpdates: Boolean(profileBundle.preferences.community_updates),
          directoryVisibility: Boolean(profileBundle.preferences.directory_visible),
          compactTables: Boolean(profileBundle.preferences.compact_tables),
        });
      }

      return { canAccessAdmin: adminAllowed };
    } catch {
      // Keep authenticated session even if secondary profile query fails
      return { canAccessAdmin: false };
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    let unsubscribe = () => {};

    async function initAuth() {
      try {
        const currentSession = await getCurrentSession();
        if (!mounted) return;
        setSession(currentSession || null);
        if (currentSession?.user) {
          await hydrateAuthenticatedUser(currentSession.user);
        }
      } catch {
        if (mounted) {
          clearAuthState();
        }
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    }

    initAuth();

    try {
      unsubscribe = subscribeToAuthChanges((event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession || null);
        if (nextSession?.user) {
          hydrateAuthenticatedUser(nextSession.user);
        } else if (event === 'SIGNED_OUT' || !nextSession) {
          clearAuthState();
        }
        setAuthLoading(false);
      });
    } catch {
      if (mounted) setAuthLoading(false);
    }

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [clearAuthState, hydrateAuthenticatedUser]);

  const registerAccount = useCallback(async (formData) => {
    const data = await signUpWithEmail({
      email: formData.email,
      password: formData.password,
      fullName: formData.fullName,
      phone: formData.phone,
      education: formData.education,
      batchYear: formData.batchYear,
    });

    const isExistingObfuscated =
      Boolean(data?.user) &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0;

    return {
      user: data?.user || null,
      session: data?.session || null,
      needsEmailConfirmation: !data?.session,
      isExistingObfuscated,
    };
  }, []);

  const loginWithEmail = useCallback(
    async ({ email, password }) => {
      const data = await signInWithEmail({ email, password });
      setSession(data?.session || null);
      let adminAllowed = false;
      if (data?.user) {
        const hydrated = await hydrateAuthenticatedUser(data.user);
        adminAllowed = Boolean(hydrated?.canAccessAdmin);
      }
      return {
        session: data?.session || null,
        user: data?.user || null,
        canAccessAdmin: adminAllowed,
      };
    },
    [hydrateAuthenticatedUser]
  );

  const sendPasswordReset = useCallback(async (email) => {
    await requestPasswordReset(email);
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut();
    } finally {
      clearAuthState();
    }
  }, [clearAuthState]);

  const updateProfile = useCallback((patch) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      if (patch.fullName !== undefined) {
        next.initials = makeInitials(patch.fullName);
      }
      return next;
    });
  }, []);

  const markNotificationRead = useCallback((id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const dismissNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const updateVerificationStatus = useCallback((id, status) => {
    setVerificationQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  }, []);

  const addLocalAnnouncement = useCallback((announcement) => {
    setAnnouncements((prev) => [
      {
        id: `ann-${Date.now()}`,
        title: announcement.title.trim(),
        audience: announcement.audience || 'All Demonstration Roles',
        status: 'Local Draft',
        body: announcement.body.trim(),
      },
      ...prev,
    ]);
  }, []);

  const togglePreference = useCallback((key) => {
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const resetDemoState = useCallback(() => {
    setNotifications(INITIAL_NOTIFICATIONS);
    setVerificationQueue(INITIAL_VERIFICATION_QUEUE);
    setAnnouncements(INITIAL_ANNOUNCEMENTS);
  }, []);

  const value = useMemo(
    () => ({
      authLoading,
      session,
      user: session?.user || null,
      isAuthenticated,
      canAccessAdmin,
      userRoles,
      membership,
      activeRoleId,
      activeRole,
      setActiveRoleId,
      profile,
      updateProfile,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      dismissNotification,
      verificationQueue,
      updateVerificationStatus,
      announcements,
      addLocalAnnouncement,
      preferences,
      togglePreference,
      registerAccount,
      loginWithEmail,
      sendPasswordReset,
      logout,
      demoLogout: logout,
      resetDemoState,
    }),
    [
      authLoading,
      session,
      isAuthenticated,
      canAccessAdmin,
      userRoles,
      membership,
      activeRoleId,
      activeRole,
      profile,
      updateProfile,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      dismissNotification,
      verificationQueue,
      updateVerificationStatus,
      announcements,
      addLocalAnnouncement,
      preferences,
      togglePreference,
      registerAccount,
      loginWithEmail,
      sendPasswordReset,
      logout,
      resetDemoState,
    ]
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
