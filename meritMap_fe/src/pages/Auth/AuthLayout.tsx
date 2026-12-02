import React from 'react';
import { Compass } from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** Shared centred card used by the login and signup pages. */
export const AuthLayout: React.FC<AuthLayoutProps> = ({ title, subtitle, children, footer }) => (
  <div className="auth-page">
    <main className="auth-card">
      <div className="auth-brand">
        <span className="auth-brand-mark" aria-hidden="true">
          <Compass size={20} />
        </span>
        <span className="auth-brand-name">MeritMap</span>
      </div>
      <h1 className="auth-title">{title}</h1>
      {subtitle && <p className="auth-subtitle">{subtitle}</p>}
      {children}
      {footer && <div className="auth-footer">{footer}</div>}
    </main>
  </div>
);

/** Shown instead of a form when the Supabase environment variables are missing or invalid. */
export const AuthNotConfigured: React.FC = () => (
  <div className="auth-notice auth-notice-warning" role="alert">
    Authentication is not configured for this environment. Set the Supabase variables in the
    frontend environment file and restart the development server.
  </div>
);

interface AuthFieldProps {
  id: string;
  label: string;
  type: 'email' | 'password';
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  disabled?: boolean;
  error?: string;
  autoFocus?: boolean;
}

/** Labelled input wired for accessibility (label `for`, `aria-invalid`, `aria-describedby`). */
export const AuthField: React.FC<AuthFieldProps> = ({
  id,
  label,
  type,
  value,
  onChange,
  autoComplete,
  disabled,
  error,
  autoFocus,
}) => {
  const errorId = `${id}-error`;
  return (
    <div className={`form-field-group ${error ? 'has-error' : ''}`.trim()}>
      <label className="form-field-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        className="form-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        // Never let the browser capitalise or "correct" credentials.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      {error && (
        <div id={errorId} className="form-field-error-msg">
          {error}
        </div>
      )}
    </div>
  );
};
