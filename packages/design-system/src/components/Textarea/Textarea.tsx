import clsx from 'clsx';
import { useId, type TextareaHTMLAttributes } from 'react';
import { FieldErrorIcon } from '../Input/FieldIcons';
import '../Input/Input.css';
import './Textarea.css';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  fullWidth?: boolean;
}

export function Textarea({ label, error, hint, fullWidth, className, id, ...props }: TextareaProps) {
  const autoId = useId();
  const textareaId = id ?? label?.toLowerCase().replace(/\s+/g, '-') ?? autoId;
  const messageId = `${textareaId}-message`;
  return (
    <div className={clsx('cc-textarea-wrapper', fullWidth && 'cc-textarea-wrapper--full')}>
      {label && (
        <label htmlFor={textareaId} className="cc-textarea__label">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={clsx('cc-textarea', error && 'cc-textarea--error', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        {...props}
      />
      {error && (
        <span id={messageId} className="cc-textarea__error cc-field-error">
          <FieldErrorIcon />
          {error}
        </span>
      )}
      {hint && !error && (
        <span id={messageId} className="cc-textarea__hint cc-field-hint">
          {hint}
        </span>
      )}
    </div>
  );
}
