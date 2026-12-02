import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { Button } from '../../components/common/Button';
import { AuthField, AuthLayout, AuthNotConfigured } from './AuthLayout';

interface FieldErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export const SignupPage: React.FC = () => {
  const { configured, signUp } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);

  // An immediate-session signup unmounts this page (PublicOnly redirects), so guard late updates.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (email.trim() === '') errors.email = 'Email is required.';
    if (password === '') errors.password = 'Password is required.';
    if (confirmPassword === '') {
      errors.confirmPassword = 'Confirm your password.';
    } else if (password !== '' && password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (submitting) return;

    const errors = validate();
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    const result = await signUp(email, password);
    if (!mounted.current) return;
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error.message);
      return;
    }

    // Passwords are never kept in state longer than needed.
    setPassword('');
    setConfirmPassword('');
    if (result.status === 'confirmation_required') {
      setConfirmationSentTo(email.trim());
    }
    // status === 'signed_in': the session change makes PublicOnly redirect into the app.
  };

  const loginLink = (
    <>
      Already have an account?{' '}
      <Link to="/login" state={location.state}>
        Sign in
      </Link>
    </>
  );

  if (configured && confirmationSentTo !== null) {
    return (
      <AuthLayout title="Check your email" footer={loginLink}>
        <div className="auth-notice auth-notice-success" role="status">
          If this email address can be registered, a confirmation link has been sent to{' '}
          <strong>{confirmationSentTo}</strong>. Confirm your email address, then sign in. You are
          not signed in yet.
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Sign up to start hiring with clarity."
      footer={loginLink}
    >
      {!configured ? (
        <AuthNotConfigured />
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="auth-notice auth-notice-error" role="alert">
              {formError}
            </div>
          )}
          <AuthField
            id="signup-email"
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="username"
            disabled={submitting}
            error={fieldErrors.email}
            autoFocus
          />
          <AuthField
            id="signup-password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            disabled={submitting}
            error={fieldErrors.password}
          />
          <AuthField
            id="signup-confirm-password"
            label="Confirm password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            disabled={submitting}
            error={fieldErrors.confirmPassword}
          />
          <Button type="submit" variant="primary" size="lg" className="auth-submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
