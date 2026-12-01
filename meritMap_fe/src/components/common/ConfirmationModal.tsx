import React, { useEffect } from 'react';
import { X, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from './Button';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  children?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  children,
  onConfirm,
  onCancel
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const getIcon = () => {
    switch (variant) {
      case 'danger':
        return <AlertCircle size={22} color="#ef4444" />;
      case 'warning':
        return <AlertTriangle size={22} color="#f59e0b" />;
      default:
        return <CheckCircle size={22} color="#6366f1" />;
    }
  };

  return (
    <div className="modal-backdrop-overlay" onClick={onCancel}>
      <div
        className="modal-dialog-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-dialog-header">
          <div className="modal-icon-wrapper">{getIcon()}</div>
          <div className="modal-header-texts">
            <h3 className="modal-dialog-title">{title}</h3>
            <p className="modal-dialog-desc">{description}</p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onCancel}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>

        {children && <div className="modal-dialog-body">{children}</div>}

        <div className="modal-dialog-footer">
          <Button variant="secondary" size="md" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'danger' ? 'primary' : 'primary'}
            size="md"
            onClick={onConfirm}
            style={variant === 'danger' ? { backgroundColor: '#ef4444' } : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};
