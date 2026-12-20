import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button } from '@careconnect/design-system';

/** A load failure that names the problem and offers a retry and a way out. */
export function LoadError({
  title,
  message,
  onRetry,
  backTo,
  backLabel,
  children,
}: {
  title: string;
  message?: string;
  onRetry?: () => void;
  backTo?: string;
  backLabel?: string;
  children?: ReactNode;
}) {
  return (
    <Alert
      variant="error"
      title={title}
      action={
        <div className="cc-frontdesk__alert-actions">
          {onRetry && (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          )}
          {backTo && (
            <Link className="cc-frontdesk__text-link" to={backTo}>
              {backLabel ?? 'Go back'}
            </Link>
          )}
        </div>
      }
    >
      {message ?? 'Check your connection, then try again.'}
      {children}
    </Alert>
  );
}

/** Turns an API error into a sentence for the user. */
export function errorText(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : '';
  if (!message || message === 'Request failed' || message === 'Invalid request' || message === 'Failed to fetch')
    return fallback;
  return message.endsWith('.') ? message : `${message}.`;
}

export function isNotFound(error: unknown): boolean {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return message.includes('not found');
}
