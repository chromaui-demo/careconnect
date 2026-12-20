import clsx from 'clsx';
import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { FieldChevronIcon, FieldErrorIcon } from './FieldIcons';
import './Input.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
  fullWidth?: boolean;
}

export function Input({ label, error, hint, icon, fullWidth, className, id, ...props }: InputProps) {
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
      <div className={clsx('cc-input__container', error && 'cc-input__container--error')}>
        {icon && <span className="cc-input__icon">{icon}</span>}
        <input
          id={inputId}
          className={clsx('cc-input', className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          {...props}
        />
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

export interface SelectProps extends InputHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
  fullWidth?: boolean;
}

export function Select({ label, error, options, fullWidth, className, id, ...props }: SelectProps) {
  const autoId = useId();
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-') ?? autoId;
  const errorId = `${selectId}-error`;

  return (
    <div className={clsx('cc-input-wrapper', fullWidth && 'cc-input-wrapper--full')}>
      {label && (
        <label htmlFor={selectId} className="cc-input__label">
          {label}
        </label>
      )}
      <span className="cc-select__wrap">
        <select
          id={selectId}
          className={clsx('cc-input cc-select', error && 'cc-input--error', className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <FieldChevronIcon className="cc-select__chevron" />
      </span>
      {error && (
        <span id={errorId} className="cc-input__error">
          <FieldErrorIcon />
          {error}
        </span>
      )}
    </div>
  );
}
