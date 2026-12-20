import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type Appointment, type PaperworkProgress } from '@careconnect/api-client';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  appointmentStatusBadge,
  formatStatusLabel,
  PageLoading,
} from '@careconnect/design-system';
import { LoadError } from '../components/LoadError';
import { PortalPage } from '../components/PortalPage';
import { visitPlace } from '../lib/visit';
import { errorMessage } from '../lib/errors';

const when = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function VisitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appt, setAppt] = useState<Appointment | null>(null);
  const [paperwork, setPaperwork] = useState<PaperworkProgress | null>(null);
  const [loading, setLoading] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setLoadError(null);
    api
      .getAppointment(id)
      .then(setAppt)
      .catch((e) => setLoadError(errorMessage(e)));
    // Paperwork is optional: a visit without forms simply shows none.
    api
      .getPaperwork(id)
      .then(setPaperwork)
      .catch(() => setPaperwork(null));
  }, [id]);

  useEffect(load, [load]);

  const run = async (action: string, fn: () => Promise<unknown>) => {
    setLoading(action);
    setActionError(null);
    try {
      await fn();
      if (id) {
        setAppt(await api.getAppointment(id));
        setPaperwork(await api.getPaperwork(id).catch(() => null));
      }
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setLoading('');
    }
  };

  if (loadError) return <LoadError what="this visit" message={loadError} onRetry={load} />;
  if (!appt) return <PageLoading label="Loading your visit…" />;

  const isVirtual = appt.serviceMode === 'virtual';
  const canCheckIn = appt.status === 'prebooked' && !isVirtual;
  const canTelemed = isVirtual && (appt.status === 'prebooked' || appt.status === 'in-office');
  const canCancel = appt.status === 'prebooked';
  const canReschedule = appt.status === 'prebooked';

  const paperworkDue = !!paperwork && !paperwork.complete && appt.status === 'prebooked';

  return (
    <PortalPage
      breadcrumbs={[{ label: 'My visits', href: '/visits' }, { label: 'Visit' }]}
      title={appt.reasonForVisit}
      subtitle={`${when.format(new Date(appt.scheduledTime))} · ${appt.provider} · ${visitPlace(appt)}`}
    >
      <div>
        <Badge variant={appointmentStatusBadge(appt.status)} dot>
          {formatStatusLabel(appt.status)}
        </Badge>
      </div>

      {actionError && (
        <Alert variant="error" title="That didn’t go through" onDismiss={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      {paperworkDue && (
        <Card padding="lg" className="portal-notice">
          <CardContent className="cc-stack cc-stack--sm">
            <strong>Intake paperwork {paperwork?.percent ?? 0}% complete</strong>
            <p className="portal-muted">Complete all forms before your visit for faster check-in.</p>
            <div>
              <Button variant="accent" onClick={() => navigate(`/visits/${id}/paperwork`)}>
                Complete paperwork
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="portal-actions portal-actions--start">
        {canCheckIn && (
          <Button
            variant="primary"
            loading={loading === 'checkin'}
            onClick={() => run('checkin', () => api.checkIn(id!))}
          >
            Check in
          </Button>
        )}
        {canTelemed && (
          <Button variant="accent" onClick={() => navigate(`/visits/${id}/telemed/waiting`)}>
            Join virtual visit
          </Button>
        )}
        {canReschedule && (
          <Button variant="secondary" onClick={() => navigate(`/visits/${id}/reschedule`)}>
            Reschedule
          </Button>
        )}
        {paperwork && !paperworkDue && (
          <Button variant="secondary" onClick={() => navigate(`/visits/${id}/paperwork`)}>
            View paperwork
          </Button>
        )}
        {canCancel && (
          <Button variant="ghost" onClick={() => navigate(`/visits/${id}/cancel`)}>
            Cancel visit
          </Button>
        )}
      </div>

      {paperwork && (
        <Card padding="lg">
          <CardContent>
            <h2 className="portal-section-title">Paperwork</h2>
            <ul className="portal-checklist">
              {paperwork.steps.map((s) => (
                <li key={s.id}>
                  <span>{s.title}</span>
                  <span className={`portal-checklist__state${s.completed ? ' portal-checklist__state--done' : ''}`}>
                    {s.completed ? 'Done' : 'To do'}
                  </span>
                  {!s.completed && (
                    <Button
                      className="portal-checklist__action"
                      size="sm"
                      variant="ghost"
                      onClick={() => navigate(`/visits/${id}/paperwork/${s.slug}`)}
                    >
                      Start
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </PortalPage>
  );
}
