import { Alert, Button } from '@careconnect/design-system';

export interface LoadErrorProps {
  /** What failed to load, e.g. "your visit". */
  what: string;
  message: string;
  onRetry: () => void;
}

/** Shown in place of page content when its data could not be loaded. */
export function LoadError({ what, message, onRetry }: LoadErrorProps) {
  return (
    <Alert
      variant="error"
      title={`We couldn’t load ${what}`}
      action={
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      {message}
    </Alert>
  );
}
