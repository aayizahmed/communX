/* ==========================================================================
   communX — Pure Local Form Validation Helpers
   Reusable across frontend forms and adaptable when backend validation arrives.
   ========================================================================== */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  const value = (email || '').trim();
  if (!value) return 'Please enter your email address.';
  if (!EMAIL_RE.test(value)) return 'Please enter a valid email address.';
  return '';
}

export function validateLoginForm(values) {
  const errors = {};
  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;

  if (!values.password || values.password.length < 4) {
    errors.password = 'Please enter a password (at least 4 characters for demo).';
  }

  return errors;
}

export function validateSignUpForm(values) {
  const errors = {};

  if (!values.fullName || values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;

  if (!values.password || values.password.length < 8) {
    errors.password = 'Use at least 8 characters for your password.';
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (values.batchYear && !/^(19|20)\d{2}$/.test(values.batchYear.trim())) {
    errors.batchYear = 'Enter a 4-digit year (e.g. 2019).';
  }

  if (!values.acceptTerms) {
    errors.acceptTerms = 'Please confirm acceptance of the placeholder terms notice.';
  }

  return errors;
}

export function computeProfileCompletion(profile) {
  if (!profile) return 0;
  const checks = [
    Boolean(profile.fullName?.trim()),
    Boolean(profile.email?.trim()),
    Boolean(profile.phone?.trim() && !profile.phone.includes('000 000')),
    Boolean(profile.education?.trim() && !profile.education.includes('Placeholder')),
    Boolean(profile.batchYear?.trim()),
    Boolean(profile.profession?.trim()),
    Boolean(profile.bio?.trim()),
    Array.isArray(profile.skills) && profile.skills.length > 0,
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}
