import React, { useEffect } from 'react';
import { RouterProvider, useRouter } from './platform/router/RouterContext';
import { PlatformProvider, usePlatform } from './platform/context/PlatformContext';
import PublicHomePage from './pages/PublicHomePage';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import MemberDashboard from './pages/MemberDashboard';
import AdminDashboard from './pages/AdminDashboard';

function ProtectedRoute({ requireAdmin = false, children }) {
  const { authLoading, isAuthenticated, canAccessAdmin } = usePlatform();
  const { navigate } = useRouter();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate('/login', { historyMode: 'replace' });
      return;
    }
    if (requireAdmin && !canAccessAdmin) {
      navigate('/dashboard', { historyMode: 'replace' });
    }
  }, [authLoading, isAuthenticated, requireAdmin, canAccessAdmin, navigate]);

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--color-ivory, #FAF9FC)',
          color: 'var(--color-forest, #60018A)',
          fontFamily: 'var(--font-sans, sans-serif)',
          fontSize: '0.875rem',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        }}
        role="status"
        aria-live="polite"
      >
        Loading session…
      </div>
    );
  }

  if (!isAuthenticated) return null;
  if (requireAdmin && !canAccessAdmin) return null;

  return children;
}

function AppRoutes() {
  const { path } = useRouter();

  if (path === '/login') {
    return <LoginPage />;
  }

  if (path === '/signup') {
    return <SignUpPage />;
  }

  if (path === '/dashboard' || path.startsWith('/dashboard/')) {
    const section = path.split('/')[2] || 'overview';
    return (
      <ProtectedRoute>
        <MemberDashboard section={section} />
      </ProtectedRoute>
    );
  }

  if (path === '/admin' || path.startsWith('/admin/')) {
    const section = path.split('/')[2] || 'overview';
    return (
      <ProtectedRoute requireAdmin>
        <AdminDashboard section={section} />
      </ProtectedRoute>
    );
  }

  // Fallback keeps existing public communX homepage intact
  return <PublicHomePage />;
}

export default function App() {
  return (
    <RouterProvider>
      <PlatformProvider>
        <AppRoutes />
      </PlatformProvider>
    </RouterProvider>
  );
}
