import { Link, useLocation } from 'react-router-dom';
import { usePageTitle } from './usePageTitle';

export function NotFoundPage() {
  const location = useLocation();
  usePageTitle('Page not found');
  return (
    <main className="ehr-status-page">
      <h1 className="ehr-status-page__title">Page not found</h1>
      <p className="ehr-status-page__text">
        There is no EHR page at <code className="ehr-status-page__path">{location.pathname}</code>. The link may be out
        of date, or the record may have moved.
      </p>
      <div className="ehr-status-page__actions">
        <Link className="ehr-status-page__button" to="/visits">
          Go to tracking board
        </Link>
        <Link className="ehr-status-page__link" to="/patients">
          Search patients
        </Link>
      </div>
    </main>
  );
}
