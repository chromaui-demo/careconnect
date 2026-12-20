import clsx from 'clsx';
import { useId, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { FieldErrorIcon } from './FieldIcons';
import './Input.css';
import './PasswordInput.css';

export interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  hint?: string;
  fullWidth?: boolean;
  /**
   * Show the eye button that reveals what was typed. Off for a field that may hold a value the
   * person should not read, such as a demo account's prefilled sign-in; the browser's own reveal
   * button is hidden too.
   */
  revealable?: boolean;
}

export function PasswordInput({
  label,
  error,
  hint,
  fullWidth,
  revealable = true,
  className,
  id,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const autoId = useId();
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-') ?? autoId;
  const messageId = `${inputId}-message`;

  return (
    <div className={clsx('cc-input-wrapper', fullWidth && 'cc-input-wrapper--full')}>
      {label && (
        <label htmlFor={inputId} className="cc-input__label">
          {label}
        </label>
      )}
      <div
        className={clsx(
          'cc-input__container',
          error && 'cc-input__container--error',
          'cc-password-input',
          !revealable && 'cc-password-input--concealed',
        )}
      >
        <input
          id={inputId}
          type={revealable && visible ? 'text' : 'password'}
          className={clsx('cc-input', className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          {...props}
        />
        {revealable && (
          <button
            type="button"
            className="cc-password-input__toggle"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-controls={inputId}
          >
            {visible ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M3 3l18 18M10.58 10.58A2 2 0 0012 14a2 2 0 001.42-.58M9.88 4.24A10.94 10.94 0 0112 5c5 0 9.27 3.11 11 7a11.8 11.8 0 01-4.12 5.12M6.61 6.61A11.37 11.37 0 002 12c1.73 3.89 6 7 11 7 1.39 0 2.72-.24 3.95-.68"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
              </svg>
            )}
          </button>
        )}
      </div>
      {error && (
        <span id={messageId} className="cc-input__error">
          <FieldErrorIcon />
          {error}
        </span>
      )}
      {hint && !error && (
        <span id={messageId} className="cc-input__hint">
          {hint}
        </span>
      )}
    </div>
  );
}
