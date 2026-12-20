import { Spinner } from '../Spinner';
import './PageLoading.css';

export interface PageLoadingProps {
  label?: string;
}

export function PageLoading({ label = 'Loading…' }: PageLoadingProps) {
  return (
    <div className="cc-page-loading" role="status" aria-live="polite">
      <Spinner size="lg" label={label} />
      <span className="cc-page-loading__label" aria-hidden="true">
        {label}
      </span>
    </div>
  );
}
