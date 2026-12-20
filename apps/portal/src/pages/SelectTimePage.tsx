import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, type TimeSlot } from '@careconnect/api-client';
import { Button, PageLoading } from '@careconnect/design-system';
import { LoadError } from '../components/LoadError';
import { PortalPage } from '../components/PortalPage';
import { StepIndicator } from '../components/StepIndicator';
import { TimeSlotPicker } from '../components/TimeSlotPicker';
import { errorMessage } from '../lib/errors';
import { PortalIcon } from '../components/PortalIcon';

const when = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function SelectTimePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [slots, setSlots] = useState<TimeSlot[] | null>(null);
  const [selected, setSelected] = useState<TimeSlot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .getSlots()
      .then((rows) => {
        setSlots(rows);
        // Coming back from a later step: keep the time already chosen.
        const prior = searchParams.get('slotTime');
        const providerId = searchParams.get('providerId');
        setSelected(rows.find((s) => s.startTime === prior && (!providerId || s.providerId === providerId)) ?? null);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [searchParams]);

  useEffect(load, [load]);

  const next = () => {
    if (!selected) return;
    const p = new URLSearchParams(searchParams);
    p.set('slotTime', selected.startTime);
    p.set('providerId', selected.providerId);
    p.set('locationId', selected.locationId);
    navigate(`/book/info?${p}`);
  };

  return (
    <PortalPage lead={<StepIndicator step={2} />} title="Choose a time" subtitle="Pick any open time below.">
      {error && <LoadError what="available times" message={error} onRetry={load} />}
      {!slots && !error && <PageLoading label="Loading available times…" />}
      {slots && <TimeSlotPicker slots={slots} selectedId={selected?.id} onSelect={setSelected} />}
      <p role="status" className={`portal-selection${selected ? ' portal-selection--set' : ''}`}>
        {selected && (
          <>
            <PortalIcon name="check" />
            {`Selected: ${when.format(new Date(selected.startTime))} with ${selected.provider}`}
          </>
        )}
      </p>
      <div className="portal-actions">
        <Button variant="ghost" onClick={() => navigate(`/book?${searchParams}`)}>
          Back
        </Button>
        <Button variant="primary" disabled={!selected} onClick={next}>
          Continue
        </Button>
      </div>
    </PortalPage>
  );
}
