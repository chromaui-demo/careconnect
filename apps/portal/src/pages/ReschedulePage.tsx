import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type TimeSlot } from '@careconnect/api-client';
import { Alert, Button, PageLoading } from '@careconnect/design-system';
import { LoadError } from '../components/LoadError';
import { PortalPage } from '../components/PortalPage';
import { TimeSlotPicker } from '../components/TimeSlotPicker';
import { errorMessage } from '../lib/errors';
import { PortalIcon } from '../components/PortalIcon';

const slotLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function ReschedulePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [slots, setSlots] = useState<TimeSlot[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [selected, setSelected] = useState<TimeSlot | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoadError('');
    setSlots(null);
    api
      .getSlots()
      .then(setSlots)
      .catch((e) => setLoadError(errorMessage(e, 'We couldn’t load available times.')));
  }, []);

  useEffect(load, [load]);

  const confirm = async () => {
    if (!id || !selected) return;
    setSaving(true);
    setError('');
    try {
      await api.rescheduleAppointment(id, {
        scheduledTime: selected.startTime,
        providerId: selected.providerId,
        locationId: selected.locationId,
      });
      navigate(`/visits/${id}`);
    } catch (e) {
      setError(errorMessage(e, 'That time is no longer open. Choose another time.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalPage
      breadcrumbs={[
        { label: 'My visits', href: '/visits' },
        { label: 'Visit', href: `/visits/${id}` },
        { label: 'Reschedule' },
      ]}
      title="Reschedule visit"
      subtitle="Choose a new time. Your current time stays booked until you confirm."
    >
      {loadError && <LoadError what="available times" message={loadError} onRetry={load} />}
      {!loadError && !slots && <PageLoading label="Loading available times" />}
      {slots && <TimeSlotPicker slots={slots} selectedId={selected?.id} onSelect={setSelected} />}
      <p className={`portal-selection${selected ? ' portal-selection--set' : ''}`} role="status">
        {selected && (
          <>
            <PortalIcon name="check" />
            {`New time: ${slotLabel.format(new Date(selected.startTime))} with ${selected.provider}`}
          </>
        )}
      </p>
      {error && (
        <Alert variant="error" title="Visit not rescheduled">
          {error}
        </Alert>
      )}
      <div className="portal-actions">
        <Button variant="ghost" onClick={() => navigate(`/visits/${id}`)}>
          Keep current time
        </Button>
        <Button variant="primary" disabled={!selected} loading={saving} onClick={confirm}>
          Confirm new time
        </Button>
      </div>
    </PortalPage>
  );
}
