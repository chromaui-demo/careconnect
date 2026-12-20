import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, type Appointment, type ServiceCategory } from '@careconnect/api-client';
import { Button, Card, CardContent, Alert, Checkbox, PageLoading, Textarea } from '@careconnect/design-system';
import { LoadError } from '../components/LoadError';
import { OptionPlates } from '../components/OptionPlates';
import { PortalIcon } from '../components/PortalIcon';
import { PortalPage } from '../components/PortalPage';
import { StepIndicator } from '../components/StepIndicator';
import { errorMessage } from '../lib/errors';
import { visitPlace } from '../lib/visit';

export function ServiceModePage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('in-person');

  return (
    <PortalPage lead={<StepIndicator step={1} />} title="How would you like to be seen?">
      <OptionPlates
        name="service-mode"
        legend="Visit type"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'in-person', label: 'In person', description: 'Visit a clinic location', area: 'frontdesk' },
          { value: 'virtual', label: 'Virtual', description: 'Video visit from home', area: 'clinical' },
        ]}
      />
      <div className="portal-actions">
        <Button variant="ghost" onClick={() => navigate('/')}>
          Back
        </Button>
        <Button
          variant="primary"
          onClick={() => navigate(mode === 'virtual' ? '/book/service/virtual' : '/book/service/in-person')}
        >
          Continue
        </Button>
      </div>
    </PortalPage>
  );
}

export function ServiceCategoryPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const mode = location.pathname.includes('virtual') ? 'virtual' : 'in-person';
  const [services, setServices] = useState<ServiceCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.admin
      .getServices()
      .then((rows) => setServices(rows.filter((s) => s.mode === mode || s.mode === 'both')))
      .catch((e) => setError(errorMessage(e)));
  }, [mode]);

  useEffect(load, [load]);

  return (
    <PortalPage
      lead={<StepIndicator step={1} />}
      title="What do you need care for?"
      subtitle={mode === 'virtual' ? 'Virtual visit' : 'In-person visit'}
    >
      {error && <LoadError what="services" message={error} onRetry={load} />}
      {!services && !error && <PageLoading label="Loading services…" />}
      {services?.length === 0 && (
        <Alert variant="info">No services are available online right now. Call the clinic to book.</Alert>
      )}
      <div className="portal-cards">
        {services?.map((s) => (
          <button
            key={s.id}
            type="button"
            className="portal-card-option"
            onClick={() => navigate(`/book?mode=${mode}&service=${encodeURIComponent(s.name)}`)}
          >
            <span className="portal-card-option__title">{s.name}</span>
            <p>{s.description}</p>
            <PortalIcon name="chevronRight" className="portal-card-option__arrow" />
          </button>
        ))}
      </div>
      <div className="portal-actions">
        <Button variant="ghost" onClick={() => navigate('/book/service')}>
          Back
        </Button>
      </div>
    </PortalPage>
  );
}

export function ChoosePatientPage() {
  const navigate = useNavigate();
  const { appointmentId } = useParams();
  const options = [
    { title: 'Myself', to: appointmentId ? `/visits/${appointmentId}/get-ready` : '/book/info?self=1' },
    { title: 'Someone else', to: '/book/info?new=1' },
    { title: 'Someone in my family', to: '/my-patients' },
  ];

  return (
    <PortalPage lead={<StepIndicator step={3} />} title="Who is this visit for?">
      <div className="portal-cards">
        {options.map((o) => (
          <button key={o.title} type="button" className="portal-card-option" onClick={() => navigate(o.to)}>
            <span className="portal-card-option__title">{o.title}</span>
            <PortalIcon name="chevronRight" className="portal-card-option__arrow" />
          </button>
        ))}
      </div>
    </PortalPage>
  );
}

export function GetReadyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  return (
    <PortalPage title="Get ready for your visit">
      <Card padding="lg">
        <CardContent>
          <ul className="portal-checklist">
            <li>Have your ID and insurance card ready</li>
            <li>Complete intake paperwork before check-in</li>
            <li>For virtual visits, test your camera and microphone</li>
          </ul>
        </CardContent>
      </Card>
      <div className="portal-actions">
        <Button variant="ghost" onClick={() => navigate(id ? `/visits/${id}` : '/visits')}>
          Back
        </Button>
        <Button variant="primary" onClick={() => navigate(id ? `/visits/${id}/paperwork` : '/visits')}>
          Continue to paperwork
        </Button>
      </div>
    </PortalPage>
  );
}

export function MyPatientsPage() {
  const navigate = useNavigate();
  return (
    <PortalPage title="My patients">
      <p className="portal-muted">
        Family members linked to your portal account appear here (demo: use Visits for history).
      </p>
      <div className="portal-actions portal-actions--start">
        <Button onClick={() => navigate('/visits')}>View visit history</Button>
        <Button variant="ghost" onClick={() => navigate('/')}>
          Home
        </Button>
      </div>
    </PortalPage>
  );
}

function useVisit(id: string | undefined) {
  const [appt, setAppt] = useState<Appointment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    if (!id) return;
    setError(null);
    api
      .getAppointment(id)
      .then(setAppt)
      .catch((e) => setError(errorMessage(e)));
  }, [id]);
  useEffect(load, [load]);
  return { appt, error, retry: load };
}

const visitWhen = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function VisitSummary({ appt }: { appt: Appointment }) {
  return (
    <p>
      <strong>{appt.reasonForVisit}</strong>
      <br />
      {visitWhen.format(new Date(appt.scheduledTime))} · {appt.provider}
      {' · '}
      {visitPlace(appt)}
    </p>
  );
}

export function CancelVisitPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { appt, error, retry } = useVisit(id);
  const [reason, setReason] = useState('');
  const [ack, setAck] = useState(false);

  if (error) return <LoadError what="this visit" message={error} onRetry={retry} />;
  if (!appt) return <PageLoading label="Loading your visit…" />;
  if (appt.status !== 'prebooked') {
    return (
      <PortalPage title="Cancel visit">
        <Alert variant="info">
          This visit can no longer be cancelled online. Call the clinic if you need to change it.
        </Alert>
        <Button variant="secondary" onClick={() => navigate(`/visits/${id}`)}>
          Back to visit
        </Button>
      </PortalPage>
    );
  }

  return (
    <PortalPage title="Cancel visit">
      <VisitSummary appt={appt} />
      <Alert variant="warning">Cancellation fees may apply for same-day visits.</Alert>
      <Textarea
        label="Reason for cancellation (optional)"
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        fullWidth
      />
      <Checkbox label="I understand this cannot be undone" checked={ack} onChange={(e) => setAck(e.target.checked)} />
      <div className="portal-actions">
        <Button variant="ghost" onClick={() => navigate(`/visits/${id}`)}>
          Keep my visit
        </Button>
        <Button
          variant="primary"
          disabled={!ack}
          onClick={() => navigate(`/visits/${id}/cancel/confirm?reason=${encodeURIComponent(reason.trim())}`)}
        >
          Continue
        </Button>
      </div>
    </PortalPage>
  );
}

export function CancelConfirmPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const reason = params.get('reason') ?? '';
  const { appt, error: loadError, retry } = useVisit(id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (!id || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.cancelAppointment(id);
      navigate('/visits');
    } catch (e) {
      setError(
        errorMessage(
          e,
          'We couldn’t confirm the cancellation. Check your visits before trying again, or call the clinic.',
        ),
      );
      setBusy(false);
    }
  };

  if (loadError) return <LoadError what="this visit" message={loadError} onRetry={retry} />;
  if (!appt) return <PageLoading label="Loading your visit…" />;

  return (
    <PortalPage title="Cancel this visit?">
      <VisitSummary appt={appt} />
      <p className="portal-muted">Reason for cancelling: {reason || 'Not given'}</p>
      {error && (
        <Alert variant="error" title="Cancellation not confirmed" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}
      <div className="portal-actions">
        <Button variant="primary" onClick={() => navigate(`/visits/${id}`)}>
          Keep my visit
        </Button>
        <Button variant="danger" loading={busy} onClick={confirm}>
          Cancel this visit
        </Button>
      </div>
    </PortalPage>
  );
}

export function StartVirtualVisitPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  return (
    <PortalPage
      breadcrumbs={[
        { label: 'My visits', href: '/visits' },
        { label: 'Visit', href: `/visits/${id}` },
        { label: 'Video visit' },
      ]}
      title="Start your video visit"
      subtitle="When you’re ready, join the waiting room. Your provider will admit you shortly."
    >
      <div className="portal-actions portal-actions--start">
        <Button variant="primary" onClick={() => navigate(`/visits/${id}/telemed/waiting`)}>
          Join waiting room
        </Button>
      </div>
    </PortalPage>
  );
}

export function AiInterviewPage() {
  const [notes, setNotes] = useState('');
  return (
    <PortalPage title="Pre-visit interview" subtitle="AI-assisted symptom collection (demo)">
      <Textarea
        label="Describe your symptoms"
        rows={4}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        fullWidth
      />
      <Button variant="primary" onClick={() => window.history.back()}>
        Save & continue
      </Button>
    </PortalPage>
  );
}
