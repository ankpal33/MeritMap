import React from 'react';

export interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  required,
  error,
  helperText,
  children,
  className = ''
}) => {
  return (
    <div className={`form-field-group ${error ? 'has-error' : ''} ${className}`.trim()}>
      <div className="form-field-label-row">
        <label className="form-field-label">
          {label}
          {required && <span className="form-field-required">*</span>}
        </label>
        {helperText && !error && (
          <span className="form-field-helper-text">{helperText}</span>
        )}
      </div>

      <div className="form-field-control-wrapper">{children}</div>

      {error && <div className="form-field-error-msg">{error}</div>}
    </div>
  );
};
