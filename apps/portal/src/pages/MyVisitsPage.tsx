import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type Appointment } from '@careconnect/api-client';
import { PageContainer } from '@careconnect/design-system';
import { LoadError } from '../components/LoadError';
import { VisitsOverview } from '../components/VisitsOverview';
import { errorMessage } from '../lib/errors';

export function MyVisitsPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setLoading(true);
    api
      .getAppointments()
      .then(setAppointments)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const visit = (id: string) => `/visits/${encodeURIComponent(id)}`;

  return (
    // The overview carries the page's headline (the next visit in one sentence), so there is no
    // separate page header here.
    <PageContainer as="div">
      <div className="cc-stack cc-stack--lg">
        {error ? (
          <>
            <h1 className="portal-sr-only">My visits</h1>
            <LoadError what="your visits" message={error} onRetry={load} />
          </>
        ) : (
          <VisitsOverview
            appointments={appointments}
            loading={loading}
            onViewVisit={(id) => navigate(visit(id))}
            onManageVisit={(id) => navigate(visit(id))}
            onJoinVideo={(id) => navigate(`${visit(id)}/telemed/waiting`)}
            onReschedule={(id) => navigate(`${visit(id)}/reschedule`)}
            // Check-in lives on the visit page, beside the paperwork it depends on.
            onCheckIn={(id) => navigate(visit(id))}
            onDirections={(id) => {
              const appt = appointments.find((a) => a.id === id);
              if (!appt) return;
              const query = encodeURIComponent(appt.location);
              window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener');
            }}
            onBook={() => navigate('/book/service')}
          />
        )}
      </div>
    </PageContainer>
  );
}
