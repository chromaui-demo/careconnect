import clsx from 'clsx';
import { formatTime } from './format';
import { CheckIcon, ErrorIcon } from './icons';
import type { SaveStatusKind } from './saveTracker';

export interface SaveStatusProps {
  id?: string;
  status: SaveStatusKind;
  dirty?: boolean;
  savedAt?: Date | null;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

/** Inline save indicator: Saving…, Saved 10:42 AM, or Not saved with a retry. */
export function SaveStatus({ id, status, dirty, savedAt, error, onRetry, className }: SaveStatusProps) {
  return (
    <div id={id} className={clsx('cc-enc-save', `cc-enc-save--${status}`, className)}>
      <span role="status" aria-live="polite" className="cc-enc-save__text">
        {status === 'saving' && 'Saving…'}
        {status === 'saved' && !dirty && savedAt && (
          <>
            <CheckIcon size={14} />
            Saved {formatTime(savedAt)}
          </>
        )}
        {status === 'error' && (
          <>
            <ErrorIcon size={14} />
            Not saved{error ? `: ${error}` : ''}. Your text is kept.
          </>
        )}
        {status !== 'saving' && status !== 'error' && dirty && 'Unsaved changes'}
      </span>
      {status === 'error' && onRetry && (
        <button type="button" className="cc-enc-link-button" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
