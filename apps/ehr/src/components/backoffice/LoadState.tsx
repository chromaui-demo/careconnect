import type { ReactNode } from 'react';
import { Alert, Button, EmptyState, Spinner } from '@careconnect/design-system';

export interface LoadStateProps {
  /** What is loading, in a few words: "claims", "lab results". */
  what: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  /** True when loaded and there is nothing to show. */
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  /** Data already on screen stays visible while a reload runs. */
  hasData?: boolean;
  children: ReactNode;
}

/** Loading, error-with-retry and empty states for one data load. */
export function LoadState({
  what,
  loading,
  error,
  onRetry,
  empty,
  emptyTitle,
  emptyDescription,
  emptyAction,
  hasData,
  children,
}: LoadStateProps) {
  if (error) {
    return (
      <Alert
        variant="error"
        title={`Couldn't load ${what}`}
        action={
          <Button size="sm" variant="secondary" onClick={onRetry} loading={loading}>
            Try again
          </Button>
        }
      >
        {error}
      </Alert>
    );
  }
  if (loading && !hasData) {
    return (
      <div className="bo-loading" role="status" aria-live="polite">
        <Spinner size="sm" aria-hidden />
        <span>Loading {what}…</span>
      </div>
    );
  }
  if (empty) {
    return <EmptyState title={emptyTitle ?? `No ${what}`} description={emptyDescription} action={emptyAction} />;
  }
  return <>{children}</>;
}
