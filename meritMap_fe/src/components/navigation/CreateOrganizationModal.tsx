import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, X } from 'lucide-react';
import { Button } from '../common/Button';
import { useOrganizations } from '../../organization/useOrganizations';
import {
  ORGANIZATION_NAME_MAX,
  validateOrganizationName,
} from '../../services/api/organizationService';

interface CreateOrganizationModalProps {
  onClose: () => void;
}

/**
 * Small "new workspace" dialog. Collects only the name (the slug is derived), validates it against
 * the backend rules, and closes only after the API confirms the creation.
 */
export const CreateOrganizationModal: React.FC<CreateOrganizationModalProps> = ({ onClose }) => {
  const { createOrganization, creating } = useOrganizations();
  const [name, setName] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const busy = submitting || creating;

  // Escape closes, but never while a request is in flight (the outcome would be invisible).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (busy) return;

    const checked = validateOrganizationName(name);
    if (!checked.ok) {
      setFieldError(checked.message);
      setFormError(null);
      return;
    }

    setFieldError(null);
    setFormError(null);
    setSubmitting(true);
    const result = await createOrganization(checked.name);
    if (!mounted.current) return;
    setSubmitting(false);

    if (result.ok) {
      onClose(); // The organization is already added and selected by the provider.
      return;
    }
    // Existing selection is untouched; show only the safe message.
    setFormError(result.error.message);
  };

  return createPortal(
    <div className="modal-backdrop-overlay" onClick={busy ? undefined : onClose}>
      <div
        className="modal-dialog-panel"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-workspace-title"
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-dialog-header">
            <div className="modal-icon-wrapper">
              <Building2 size={20} color="#6366f1" />
            </div>
            <div className="modal-header-texts">
              <h3 className="modal-dialog-title" id="create-workspace-title">
                Create workspace
              </h3>
              <p className="modal-dialog-desc">
                A workspace holds your hiring team. You will be its owner.
              </p>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              disabled={busy}
              aria-label="Close dialog"
            >
              <X size={16} />
            </button>
          </div>

          <div className="modal-dialog-body workspace-create-body">
            {formError && (
              <div className="auth-notice auth-notice-error" role="alert">
                {formError}
              </div>
            )}
            <div className={`form-field-group ${fieldError ? 'has-error' : ''}`.trim()}>
              <label className="form-field-label" htmlFor="workspace-name">
                Workspace name
              </label>
              <input
                id="workspace-name"
                name="workspace-name"
                type="text"
                className="form-input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={busy}
                maxLength={ORGANIZATION_NAME_MAX + 50}
                autoComplete="off"
                autoFocus
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={fieldError ? 'workspace-name-error' : undefined}
              />
              {fieldError && (
                <div id="workspace-name-error" className="form-field-error-msg">
                  {fieldError}
                </div>
              )}
            </div>
          </div>

          <div className="modal-dialog-footer">
            <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? 'Creating…' : 'Create workspace'}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};
