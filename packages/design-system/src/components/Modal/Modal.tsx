import clsx from 'clsx';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from '../Button';
import { useDialogFocus } from '../../utils/focus';
import './Modal.css';

export interface ModalProps {
  open: boolean;
  title: string;
  children: ReactNode;
  /** Optional line under the title, announced as the dialog's description. */
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Shows a primary action next to Cancel in the footer. */
  onConfirm?: () => void;
  /** Disables the primary action, e.g. while required fields are empty. */
  confirmDisabled?: boolean;
  /** Shows a spinner on the primary action and blocks closing while the action runs. */
  confirmLoading?: boolean;
  confirmVariant?: 'primary' | 'danger';
  /**
   * Associates the primary action with a `<form id>` inside the dialog so it submits that form
   * (native validation, Enter-to-submit). When set, `onConfirm` is optional.
   */
  formId?: string;
  /** Replaces the default Cancel/confirm footer. Pass `null` to render no footer. */
  footer?: ReactNode | null;
  onClose: () => void;
  size?: 'sm' | 'md' | 'lg';
  /**
   * The dialog holds unsaved input. Escape, the close button, Cancel and a backdrop click then ask
   * before discarding it instead of closing straight away.
   */
  dirty?: boolean;
  /** Question shown before discarding unsaved input. */
  discardMessage?: string;
  /** Close when the backdrop is clicked. Defaults to true; with `dirty` the click asks first. */
  closeOnBackdrop?: boolean;
}

export function Modal({
  open,
  title,
  children,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  confirmDisabled,
  confirmLoading,
  confirmVariant = 'primary',
  formId,
  footer,
  onClose,
  size = 'md',
  dirty = false,
  discardMessage = 'Discard the information you entered?',
  closeOnBackdrop = true,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  // Without form fields, start on the first control in the body, else Cancel, never the × button.
  useDialogFocus(dialogRef, open, (root) =>
    root.querySelector<HTMLElement>(
      '.cc-modal__body a[href], .cc-modal__body button:not([disabled]), .cc-modal__footer button:not([disabled])',
    ),
  );

  useEffect(() => {
    if (!open) setConfirmingDiscard(false);
  }, [open]);

  useEffect(() => {
    if (confirmingDiscard) dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, [confirmingDiscard]);

  const requestClose = useCallback(() => {
    if (confirmLoading) return;
    if (dirty) {
      setConfirmingDiscard(true);
      return;
    }
    onClose();
  }, [confirmLoading, dirty, onClose]);

  if (!open) return null;

  const showConfirm = Boolean(onConfirm || formId);
  const defaultFooter = (
    <>
      <Button variant="ghost" onClick={requestClose} disabled={confirmLoading}>
        {cancelLabel}
      </Button>
      {showConfirm && (
        <Button
          variant={confirmVariant}
          type={formId ? 'submit' : 'button'}
          form={formId}
          onClick={formId ? undefined : onConfirm}
          disabled={confirmDisabled}
          loading={confirmLoading}
        >
          {confirmLabel}
        </Button>
      )}
    </>
  );

  return (
    <div
      className="cc-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && closeOnBackdrop) requestClose();
      }}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className={clsx('cc-modal', `cc-modal--${size}`)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || event.defaultPrevented) return;
          event.preventDefault();
          event.stopPropagation();
          if (confirmingDiscard) setConfirmingDiscard(false);
          else requestClose();
        }}
      >
        <header className="cc-modal__header">
          <div className="cc-modal__heading">
            <h2 id={titleId} className="cc-modal__title">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="cc-modal__description">
                {description}
              </p>
            )}
          </div>
          <button type="button" className="cc-modal__close" onClick={requestClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </header>
        <div className="cc-modal__body">{children}</div>
        {confirmingDiscard ? (
          <footer className="cc-modal__footer cc-modal__footer--discard">
            <p className="cc-modal__discard-text" role="alert">
              {discardMessage}
            </p>
            <Button variant="ghost" onClick={() => setConfirmingDiscard(false)} data-autofocus>
              Keep editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmingDiscard(false);
                onClose();
              }}
            >
              Discard
            </Button>
          </footer>
        ) : (
          footer !== null && <footer className="cc-modal__footer">{footer ?? defaultFooter}</footer>
        )}
      </div>
    </div>
  );
}
