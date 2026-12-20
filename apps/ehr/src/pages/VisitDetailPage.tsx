import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Appointment, type Encounter } from '@careconnect/api-client';
import {
  Alert,
  Badge,
  Button,
  DatePicker,
  EmptyState,
  Input,
  Modal,
  PageLoading,
  PatientAvatar,
  appointmentStatusBadge,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import {
  dobWithAge,
  formatClock,
  formatDayTime,
  fullName,
  localDateKey,
  locationLabel,
  modeLabel,
  parseTime,
  providerLabel,
  sexLabel,
  statusLabel,
} from '../components/frontdesk/format';
import { LoadError, errorText, isNotFound } from '../components/frontdesk/LoadError';
import { WaitTime, useNow } from '../components/frontdesk/WaitTime';
import { UndoBar, type UndoNotice } from '../components/frontdesk/UndoBar';
import '../components/frontdesk/frontdesk.css';
import { usePageTitle } from '../shell/usePageTitle';

/** Back to wherever the user came from; the tracking board when the page was opened directly. */
function useBack(fallback: string) {
  const navigate = useNavigate();
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(fallback);
  };
}

const charted = (enc: Encounter | null) =>
  !!enc && (!!enc.hpi || !!enc.assessment || !!enc.plan || !!enc.vitals || enc.status !== 'in-progress');

export function VisitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const back = useBack('/visits');
  const { push } = useToast();
  const now = useNow();
  const [appt, setAppt] = useState<Appointment | null>(null);
  const [encounter, setEncounter] = useState<Encounter | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'not-found' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState<UndoNotice | null>(null);
  const dismissUndo = useCallback(() => setUndo(null), []);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setState('loading');
    try {
      const visit = await api.getAppointment(id);
      setAppt(visit);
      setState('ready');
      api
        .getEncounterByAppointment(id)
        .then(setEncounter)
        .catch(() => setEncounter(null));
    } catch (e) {
      if (isNotFound(e)) setState('not-found');
      else {
        setLoadError(errorText(e, 'The visit could not be loaded.'));
        setState('error');
      }
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  usePageTitle(appt?.patient && `${appt.patient.firstName} ${appt.patient.lastName} · Visit`);

  if (state === 'loading')
    return (
      <PageContainer title="Visit details">
        <PageLoading label="Loading visit…" />
      </PageContainer>
    );

  if (state === 'not-found' || (state === 'ready' && !appt))
    return (
      <PageContainer title="Visit not found">
        <EmptyState
          headingLevel={2}
          title="This visit doesn’t exist"
          description="The link may be out of date, or the visit was removed."
          action={
            <Link className="cc-frontdesk__text-link" to="/visits">
              Go to the tracking board
            </Link>
          }
        />
      </PageContainer>
    );

  if (state === 'error' || !appt)
    return (
      <PageContainer title="Visit details">
        <LoadError
          title="The visit could not be loaded"
          message={loadError}
          onRetry={() => void load()}
          backTo="/visits"
          backLabel="Go to the tracking board"
        />
      </PageContainer>
    );

  const name = fullName(appt.patient) || 'Unknown patient';
  const isVideo = appt.serviceMode === 'virtual';

  const checkIn = async () => {
    setBusy(true);
    try {
      const updated = await api.checkIn(appt.id);
      setAppt(updated);
      setUndo({
        id: `${appt.id}-${Date.now()}`,
        message: `${name} checked in at ${formatClock(updated.checkInTime)}.`,
        onUndo: async () => {
          setAppt(await api.undoCheckIn(appt.id));
          setEncounter(null);
          push(`Check-in undone. ${name} is prebooked again.`, 'info');
        },
      });
      api
        .getEncounterByAppointment(appt.id)
        .then(setEncounter)
        .catch(() => undefined);
    } catch (e) {
      push(`${name} was not checked in. ${errorText(e, 'Try again.')}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const cancelVisit = async () => {
    setBusy(true);
    try {
      setAppt(await api.cancelAppointment(appt.id));
      setConfirmCancel(false);
      push(`Visit cancelled for ${name}.`, 'success');
    } catch (e) {
      push(`The visit was not cancelled. ${errorText(e, 'Try again.')}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  let primary = null;
  if (appt.status === 'prebooked')
    primary = (
      <Button variant="primary" loading={busy} onClick={checkIn}>
        Check in
      </Button>
    );
  else if (appt.status === 'in-office')
    primary = isVideo ? (
      <Button variant="primary" onClick={() => navigate(`/telemed/${appt.id}/waiting`)}>
        Join video visit
      </Button>
    ) : (
      <Button variant="primary" onClick={() => navigate(`/encounter/${appt.id}`)}>
        {charted(encounter) ? 'Open encounter' : 'Start encounter'}
      </Button>
    );
  else if (appt.status === 'completed')
    primary = (
      <Button variant="secondary" onClick={() => navigate(`/encounter/${appt.id}`)}>
        Open encounter
      </Button>
    );

  const scheduled = parseTime(appt.scheduledTime);
  const isToday = scheduled ? localDateKey(scheduled) === localDateKey(new Date(now)) : false;

  return (
    <PageContainer
      title="Visit details"
      actions={
        <Button variant="ghost" onClick={back}>
          Back
        </Button>
      }
    >
      <div className="cc-visit">
        <section className="cc-visit__header" aria-label="Patient">
          {appt.patient && <PatientAvatar patient={appt.patient} size="lg" />}
          <div className="cc-visit__who">
            <div className="cc-visit__name-row">
              <h2 className="cc-visit__name">
                {appt.patientId ? <Link to={`/patient/${appt.patientId}`}>{name}</Link> : name}
              </h2>
              <Badge variant={appointmentStatusBadge(appt.status)} dot>
                {statusLabel(appt.status)}
              </Badge>
            </div>
            <p className="cc-visit__meta">
              {[
                appt.patient?.mrn,
                appt.patient?.dateOfBirth && `DOB ${dobWithAge(appt.patient.dateOfBirth)}`,
                appt.patient && sexLabel(appt.patient.gender),
                appt.patient?.phone,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </section>

        <div className="cc-visit__actions">
          {primary}
          {appt.status === 'prebooked' && (
            <Button variant="secondary" onClick={() => setRescheduling(true)}>
              Reschedule
            </Button>
          )}
          {appt.status === 'cancelled' && (
            <Button variant="secondary" onClick={() => setRescheduling(true)}>
              Rebook
            </Button>
          )}
          {appt.patientId && (
            <Button variant="ghost" onClick={() => navigate(`/patient/${appt.patientId}`)}>
              Patient chart
            </Button>
          )}
          {appt.status === 'prebooked' && (
            <Button variant="ghost" className="cc-visit__cancel" onClick={() => setConfirmCancel(true)}>
              Cancel visit
            </Button>
          )}
        </div>

        <section className="cc-visit__details" aria-labelledby="visit-details-heading">
          <h2 id="visit-details-heading" className="cc-frontdesk__section-title">
            Visit
          </h2>
          <dl className="cc-dl">
            <div>
              <dt>Scheduled</dt>
              <dd>{formatDayTime(appt.scheduledTime) || 'Not scheduled'}</dd>
            </div>
            <div>
              <dt>Arrived</dt>
              <dd>
                {appt.checkInTime && appt.status !== 'prebooked' ? (
                  <span className="cc-visit__arrived">
                    {isToday ? formatClock(appt.checkInTime) : formatDayTime(appt.checkInTime)}
                    {appt.status === 'in-office' && <WaitTime since={appt.checkInTime} now={now} />}
                  </span>
                ) : (
                  'Not arrived'
                )}
              </dd>
            </div>
            <div>
              <dt>Reason</dt>
              <dd>{appt.reasonForVisit}</dd>
            </div>
            <div>
              <dt>Visit type</dt>
              <dd>
                {appt.visitType ? `${appt.visitType} · ` : ''}
                {modeLabel(appt.serviceMode)}
              </dd>
            </div>
            <div>
              <dt>Provider</dt>
              <dd>{providerLabel(appt.provider)}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>
                {isVideo
                  ? `Video visit${appt.location && appt.location !== 'Unknown' ? ` from ${appt.location}` : ''}`
                  : locationLabel(appt)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <Modal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel this visit?"
        description={`${name} · ${formatDayTime(appt.scheduledTime)}`}
        confirmLabel="Cancel visit"
        cancelLabel="Keep visit"
        confirmVariant="danger"
        confirmLoading={busy}
        onConfirm={cancelVisit}
        size="sm"
      >
        <p className="cc-frontdesk__hint">The visit moves to Cancelled. You can rebook it from this page.</p>
      </Modal>

      <RescheduleDialog
        open={rescheduling}
        appt={appt}
        onClose={() => setRescheduling(false)}
        onSaved={(updated) => {
          setAppt(updated);
          setRescheduling(false);
          push(`${name} is now booked for ${formatDayTime(updated.scheduledTime)}.`, 'success');
        }}
      />
      <UndoBar notice={undo} onDone={dismissUndo} />
    </PageContainer>
  );
}

function RescheduleDialog({
  open,
  appt,
  onClose,
  onSaved,
}: {
  open: boolean;
  appt: Appointment;
  onClose: () => void;
  onSaved: (appt: Appointment) => void;
}) {
  const formId = useId();
  const current = parseTime(appt.scheduledTime);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setDay(current ? localDateKey(current) : '');
    setTime(current ? current.toTimeString().slice(0, 5) : '09:00');
    setTouched(false);
    setError('');
    // Reset only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const when = day && time ? new Date(`${day}T${time}`) : null;
  const problem = !day
    ? 'Choose a date.'
    : !time
      ? 'Choose a time.'
      : when && when.getTime() < Date.now()
        ? 'Choose a time in the future.'
        : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (problem || !when || saving) return;
    setSaving(true);
    setError('');
    try {
      onSaved(await api.rescheduleAppointment(appt.id, { scheduledTime: when.toISOString() }));
    } catch (e) {
      setError(errorText(e, 'The visit was not rescheduled. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={appt.status === 'cancelled' ? 'Rebook visit' : 'Reschedule visit'}
      description={`Same provider and location. Currently ${formatDayTime(appt.scheduledTime)}.`}
      formId={formId}
      confirmLabel="Save new time"
      confirmLoading={saving}
      size="sm"
    >
      <form id={formId} className="cc-frontdesk__form" onSubmit={submit} noValidate>
        {error && <Alert variant="error">{error}</Alert>}
        <div className="cc-frontdesk__form-row">
          <DatePicker
            id="reschedule-date"
            label="Date"
            value={day}
            min={localDateKey()}
            onChange={(e) => setDay(e.target.value)}
            error={touched && !day ? problem : undefined}
            fullWidth
          />
          <Input
            id="reschedule-time"
            label="Time"
            type="time"
            step={900}
            value={time}
            onChange={(e) => setTime(e.target.value)}
            error={touched && day ? problem : undefined}
            fullWidth
          />
        </div>
      </form>
    </Modal>
  );
}
