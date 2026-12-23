import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from 'lucide-react';
import { BRAND } from '../data/siteContent';
import SplitTextReveal from '../components/SplitTextReveal';
import { validateSignUpForm } from '../platform/utils/validation';
import { usePlatform } from '../platform/context/PlatformContext';
import { useRouter } from '../platform/router/RouterContext';
import { useAuthEntrance } from '../platform/hooks/useAuthEntrance';

export default function SignUpPage() {
  const pageRef = useRef(null);
  const { registerAccount } = usePlatform();
  const { navigate } = useRouter();
  useAuthEntrance(pageRef);

  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    education: '',
    batchYear: '',
    acceptTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [existingNotice, setExistingNotice] = useState(false);

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateSignUpForm(values);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const result = await registerAccount(values);
      if (result.isExistingObfuscated) {
        setExistingNotice(true);
        setSubmitted(true);
      } else if (result.session) {
        navigate('/dashboard');
      } else {
        setExistingNotice(false);
        setSubmitted(true);
      }
    } catch (err) {
      const msg = err?.message || 'Unable to complete registration. Please try again.';
      if (/already registered|already exists/i.test(msg)) {
        setSubmitError('An account with this email already exists. Please log in instead.');
      } else {
        setSubmitError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div ref={pageRef} className="cx-auth-page">
      <aside className="cx-auth-aside">
        <img
          src="/images/temporary/ivy-campus-entrance.jpg"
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
              Join the foundation as it forms.
            </h2>
            <p className="type-serif-accent cx-auth-aside-tagline cx-auth-aside-stagger">
              {BRAND.tagline}
            </p>
          </div>

          <p className="cx-auth-aside-note cx-auth-aside-stagger">
            Email verification is required before signing in. Membership approval is reviewed separately by communX administrators.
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

          {!submitted ? (
            <>
              <div className="cx-auth-heading">
                <span className="cx-portal-eyebrow type-label cx-auth-stagger">Registration</span>
                <SplitTextReveal
                  as="h1"
                  text="Create your account"
                  mode="words"
                  trigger="immediate"
                  className="type-display-md"
                  delay={0.28}
                  stagger={0.055}
                  duration={0.85}
                />
                <p className="type-body cx-auth-stagger" style={{ color: 'var(--color-charcoal)' }}>
                  Register for communX. After confirming your email address, your membership enters administrator review.
                </p>
              </div>

              {submitError && (
                <div className="cx-notice-box cx-auth-stagger" role="alert" style={{ borderColor: 'rgba(247, 43, 132, 0.55)', backgroundColor: '#FFF0F6', color: '#60018A' }}>
                  <strong>Registration Error:</strong> {submitError}
                </div>
              )}

              <form className="cx-auth-form cx-auth-stagger" onSubmit={handleSubmit} noValidate>
                <div className="cx-field">
                  <label htmlFor="signup-name" className="cx-field-label">
                    Full Name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    placeholder="Your full name"
                    className={`cx-input ${errors.fullName ? 'has-error' : ''}`}
                    value={values.fullName}
                    onChange={handleChange('fullName')}
                  />
                  {errors.fullName && <span className="cx-field-error">{errors.fullName}</span>}
                </div>

                <div className="cx-field">
                  <label htmlFor="signup-email" className="cx-field-label">
                    Email Address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    className={`cx-input ${errors.email ? 'has-error' : ''}`}
                    value={values.email}
                    onChange={handleChange('email')}
                  />
                  {errors.email && <span className="cx-field-error">{errors.email}</span>}
                </div>

                <div className="cx-auth-row-2">
                  <div className="cx-field">
                    <label htmlFor="signup-password" className="cx-field-label">
                      Password
                    </label>
                    <div className="cx-input-wrap">
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min 8 characters"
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
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {errors.password && <span className="cx-field-error">{errors.password}</span>}
                  </div>

                  <div className="cx-field">
                    <label htmlFor="signup-confirm" className="cx-field-label">
                      Confirm Password
                    </label>
                    <div className="cx-input-wrap">
                      <input
                        id="signup-confirm"
                        type={showConfirm ? 'text' : 'password'}
                        placeholder="Re-enter password"
                        className={`cx-input ${errors.confirmPassword ? 'has-error' : ''}`}
                        value={values.confirmPassword}
                        onChange={handleChange('confirmPassword')}
                      />
                      <button
                        type="button"
                        className="cx-pw-toggle"
                        onClick={() => setShowConfirm((prev) => !prev)}
                        aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                      >
                        {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <span className="cx-field-error">{errors.confirmPassword}</span>
                    )}
                  </div>
                </div>

                <div className="cx-auth-row-2">
                  <div className="cx-field">
                    <label htmlFor="signup-phone" className="cx-field-label">
                      Contact Number <span className="cx-field-opt">(optional)</span>
                    </label>
                    <input
                      id="signup-phone"
                      type="tel"
                      placeholder="+00 000 000 0000"
                      className="cx-input"
                      value={values.phone}
                      onChange={handleChange('phone')}
                    />
                  </div>

                  <div className="cx-field">
                    <label htmlFor="signup-batch" className="cx-field-label">
                      Batch Year <span className="cx-field-opt">(optional)</span>
                    </label>
                    <input
                      id="signup-batch"
                      type="text"
                      inputMode="numeric"
                      placeholder="e.g. 2019"
                      className={`cx-input ${errors.batchYear ? 'has-error' : ''}`}
                      value={values.batchYear}
                      onChange={handleChange('batchYear')}
                    />
                    {errors.batchYear && <span className="cx-field-error">{errors.batchYear}</span>}
                  </div>
                </div>

                <div className="cx-field">
                  <label htmlFor="signup-edu" className="cx-field-label">
                    Educational Background <span className="cx-field-opt">(optional)</span>
                  </label>
                  <input
                    id="signup-edu"
                    type="text"
                    placeholder="School / stream / background"
                    className="cx-input"
                    value={values.education}
                    onChange={handleChange('education')}
                  />
                </div>

                <div className="cx-field">
                  <label className="cx-checkbox">
                    <input
                      type="checkbox"
                      checked={values.acceptTerms}
                      onChange={handleChange('acceptTerms')}
                    />
                    <span>
                      I accept the communX Terms & Privacy notice.
                    </span>
                  </label>
                  {errors.acceptTerms && <span className="cx-field-error">{errors.acceptTerms}</span>}
                </div>

                <button type="submit" className="cx-btn-primary" disabled={isSubmitting}>
                  <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
                  <ArrowRight size={15} strokeWidth={1.7} />
                </button>
              </form>

              <div className="cx-auth-switch cx-auth-stagger">
                <span>Already have an account?</span>
                <button
                  type="button"
                  className="cx-btn-ghost"
                  onClick={() => navigate('/login')}
                >
                  Login →
                </button>
              </div>
            </>
          ) : (
            <div className="cx-auth-success" role="status">
              <span className="cx-tag cx-tag--champagne">
                <Check size={13} strokeWidth={2.2} />
                <span>{existingNotice ? 'Account Check' : 'Email Confirmation Pending'}</span>
              </span>
              <h1 className="type-display-md">
                {existingNotice ? 'Check your email or log in' : 'Confirm your email address'}
              </h1>
              <p className="type-body" style={{ color: 'var(--color-charcoal)' }}>
                {existingNotice ? (
                  <>
                    If <strong>{values.email}</strong> is not yet registered, you will receive a confirmation link shortly. If you already registered earlier, please check your inbox or log in.
                  </>
                ) : (
                  <>
                    Thank you, <strong>{values.fullName}</strong>. We have submitted your registration for <strong>{values.email}</strong>. Please open the confirmation link in your email before logging in.
                  </>
                )}
              </p>
              <div className="cx-notice-box">
                <strong>Next steps:</strong> Email confirmation activates your login. Membership verification and role assignment are reviewed separately by an administrator.
              </div>
              <div className="cx-auth-utility">
                <button type="button" className="cx-btn-primary" onClick={() => navigate('/login')}>
                  <span>Go to Login</span>
                  <ArrowRight size={15} strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  className="cx-btn-outline"
                  onClick={() => navigate('/')}
                >
                  Back to communX
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
