import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { BRAND } from '../data/siteContent';
import SplitTextReveal from '../components/SplitTextReveal';
import { validateEmail, validateLoginForm } from '../platform/utils/validation';
import { usePlatform } from '../platform/context/PlatformContext';
import { useRouter } from '../platform/router/RouterContext';
import { useAuthEntrance } from '../platform/hooks/useAuthEntrance';

export default function LoginPage() {
  const pageRef = useRef(null);
  const {
    loginWithEmail,
    sendPasswordReset,
    isAuthenticated,
    authLoading,
    canAccessAdmin,
  } = usePlatform();
  const { navigate } = useRouter();
  useAuthEntrance(pageRef);

  const [values, setValues] = useState({
    email: '',
    password: '',
    rememberMe: true,
  });
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [isSendingReset, setIsSendingReset] = useState(false);

  // Surface any Auth redirect error from email confirmation links
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const errDesc =
      searchParams.get('error_description') || hashParams.get('error_description');
    if (errDesc) {
      setAuthError(errDesc);
    }
  }, []);

  // Redirect once authenticated (including returning from email confirmation callback)
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(canAccessAdmin ? '/admin' : '/dashboard', { historyMode: 'replace' });
    }
  }, [authLoading, isAuthenticated, canAccessAdmin, navigate]);

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (authError) setAuthError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateLoginForm(values);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setAuthError('');
    setIsSubmitting(true);
    try {
      const result = await loginWithEmail({
        email: values.email,
        password: values.password,
      });
      if (result.canAccessAdmin) {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = err?.message || 'Unable to sign in. Please try again.';
      if (/email not confirmed/i.test(msg)) {
        setAuthError(
          'Your email address has not been confirmed yet. Please click the confirmation link in your inbox before signing in.'
        );
      } else if (/invalid login credentials/i.test(msg)) {
        setAuthError('Incorrect email address or password.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const err = validateEmail(forgotEmail);
    if (err) {
      setForgotError(err);
      setForgotMessage('');
      return;
    }
    setForgotError('');
    setForgotMessage('');
    setIsSendingReset(true);
    try {
      await sendPasswordReset(forgotEmail);
      setForgotMessage(
        'If an account exists for that email address, a password reset link has been requested.'
      );
    } catch (resetErr) {
      setForgotError(resetErr?.message || 'Unable to send password reset email.');
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div ref={pageRef} className="cx-auth-page">
      <aside className="cx-auth-aside">
        <img
          src="/images/temporary/school-corridor-hero.jpg"
          alt=""
          className="cx-auth-aside-bg"
          aria-hidden="true"
        />
        <div className="cx-auth-aside-scrim" aria-hidden="true" />
        <div className="cx-auth-aside-inner">
          <button type="button" onClick={() => navigate('/')} className="cx-auth-brand cx-auth-aside-stagger">
            <span className="cx-auth-brand-dot" aria-hidden="true" />
            <span>{BRAND.name}</span>
          </button>

          <div className="cx-auth-aside-copy">
            <span className="type-label cx-auth-aside-stagger" style={{ color: 'rgba(250,249,252,0.74)' }}>
              communX
            </span>
            <h2 className="type-display-lg cx-auth-aside-stagger" style={{ color: 'var(--color-ivory)' }}>
              A shared beginning, taking shape.
            </h2>
            <p className="type-serif-accent cx-auth-aside-tagline cx-auth-aside-stagger">
              {BRAND.tagline}
            </p>
          </div>

          <p className="cx-auth-aside-note cx-auth-aside-stagger">
            Sign in with your verified communX account. Role access and membership status are enforced by the server.
          </p>
        </div>
      </aside>

      <main className="cx-auth-main">
        <div className="cx-auth-card">
          <button
            type="button"
            className="cx-auth-back type-label cx-auth-stagger"
            onClick={() => navigate('/')}
          >
            <ArrowLeft size={14} strokeWidth={1.6} />
            <span>Back to communX</span>
          </button>

          <div className="cx-auth-heading">
            <span className="cx-portal-eyebrow type-label cx-auth-stagger">Member Access</span>
            <SplitTextReveal
              as="h1"
              text="Sign in to communX"
              mode="words"
              trigger="immediate"
              className="type-display-md"
              delay={0.28}
              stagger={0.06}
              duration={0.85}
            />
            <p className="type-body cx-auth-stagger" style={{ color: 'var(--color-charcoal)' }}>
              Sign in with your confirmed email address and password to access your communX portal.
            </p>
          </div>

          {authError && (
            <div className="cx-notice-box cx-auth-stagger" role="alert" style={{ borderColor: 'rgba(247, 43, 132, 0.55)', backgroundColor: '#FFF0F6', color: '#60018A' }}>
              <strong>Sign In Failed:</strong> {authError}
            </div>
          )}

          {!forgotOpen ? (
            <form className="cx-auth-form cx-auth-stagger" onSubmit={handleSubmit} noValidate>
              <div className="cx-field">
                <label htmlFor="login-email" className="cx-field-label">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  className={`cx-input ${errors.email ? 'has-error' : ''}`}
                  value={values.email}
                  onChange={handleChange('email')}
                />
                {errors.email && <span className="cx-field-error">{errors.email}</span>}
              </div>

              <div className="cx-field">
                <label htmlFor="login-password" className="cx-field-label">
                  Password
                </label>
                <div className="cx-input-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    className={`cx-input ${errors.password ? 'has-error' : ''}`}
                    value={values.password}
                    onChange={handleChange('password')}
                  />
                  <button
                    type="button"
                    className="cx-pw-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {errors.password && <span className="cx-field-error">{errors.password}</span>}
              </div>

              <div className="cx-auth-utility">
                <label className="cx-checkbox">
                  <input
                    type="checkbox"
                    checked={values.rememberMe}
                    onChange={handleChange('rememberMe')}
                  />
                  <span>Keep session active</span>
                </label>

                <button
                  type="button"
                  className="cx-btn-ghost"
                  onClick={() => {
                    setForgotOpen(true);
                    setForgotEmail(values.email);
                    setForgotMessage('');
                    setForgotError('');
                  }}
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" className="cx-btn-primary" disabled={isSubmitting}>
                <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight size={15} strokeWidth={1.7} />
              </button>
            </form>
          ) : (
            <form className="cx-auth-form" onSubmit={handleForgotSubmit} noValidate>
              <div className="cx-notice-box">
                Enter your registered email address to request a password reset link.
              </div>
              <div className="cx-field">
                <label htmlFor="forgot-email" className="cx-field-label">
                  Account Email
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  placeholder="name@example.com"
                  className={`cx-input ${forgotError ? 'has-error' : ''}`}
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
                {forgotError && <span className="cx-field-error">{forgotError}</span>}
              </div>
              {forgotMessage && (
                <div className="cx-notice-box" role="status">
                  {forgotMessage}
                </div>
              )}
              <div className="cx-auth-utility">
                <button
                  type="button"
                  className="cx-btn-outline"
                  onClick={() => setForgotOpen(false)}
                >
                  Back to Login
                </button>
                <button type="submit" className="cx-btn-primary" disabled={isSendingReset}>
                  {isSendingReset ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          )}

          <div className="cx-auth-switch cx-auth-stagger">
            <span>New to communX?</span>
            <button
              type="button"
              className="cx-btn-ghost"
              onClick={() => navigate('/signup')}
            >
              Sign Up →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
