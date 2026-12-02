import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { Button } from '../../components/common/Button';
import { AuthField, AuthLayout, AuthNotConfigured } from './AuthLayout';

export const LoginPage: React.FC = () => {
  const { configured, signIn } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // A successful sign-in unmounts this page (PublicOnly redirects), so guard late state updates.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (submitting) return;

    if (email.trim() === '' || password === '') {
      setFormError('Enter your email address and password.');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    const result = await signIn(email, password);
    if (!mounted.current) return;
    setSubmitting(false);

    if (!result.ok) {
      setPassword('');
      setFormError(result.error.message);
    }
    // On success the session change makes PublicOnly redirect to the preserved location.
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Welcome back. Sign in to your MeritMap workspace."
      footer={
        <>
          New to MeritMap?{' '}
          <Link to="/signup" state={location.state}>
            Create an account
          </Link>
        </>
      }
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
            id="login-email"
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="username"
            disabled={submitting}
            autoFocus
          />
          <AuthField
            id="login-password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            disabled={submitting}
          />
          <Button type="submit" variant="primary" size="lg" className="auth-submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
