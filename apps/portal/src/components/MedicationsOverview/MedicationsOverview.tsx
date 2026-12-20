import clsx from 'clsx';
import { useId, useState, type CSSProperties } from 'react';
import type { PortalMedication, RefillRequest } from '@careconnect/api-client';
import { Badge, Button, Skeleton, type BadgeVariant } from '@careconnect/design-system';
import { PersonAvatar } from '../PersonAvatar';
import { PortalIcon } from '../PortalIcon';
import { shortClinicianName } from '../../lib/clinicians';
import { currentRefill, dosageParts, isCurrentMedication, uniqueMedications } from '../../lib/medications';
import { calendarDaysBetween, calendarNoon, resolveNow, type NowInput } from '../../lib/time';
import './MedicationsOverview.css';

export interface MedicationsOverviewProps {
  /** Medications as the API sends them; repeats are collapsed here. */
  medications: PortalMedication[];
  refills: RefillRequest[];
  /** Still loading: the headline waits and the lead card shows its skeleton. */
  loading?: boolean;
  /** Fixed time for stories; the page leaves it out and uses the clock. */
  now?: NowInput;
  timeZone?: string;
  /** Sends a refill request for the current supply. The button is busy until it settles. */
  onRequestRefill: (medication: PortalMedication) => void | Promise<void>;
  /** Opens the refill form for a medication (another pharmacy, a note for the clinician). */
  onRefillForm?: (medication: PortalMedication) => void;
}

/** How a supply stands against today. */
type Supply = 'ok' | 'soon' | 'out';

interface MedView {
  med: PortalMedication;
  strength: string;
  sig: string;
  refillsLeft?: number;
  runsOut?: Date;
  /** Calendar days from today to the run-out day (negative once it has passed). */
  daysLeft?: number;
  /** Share of the current supply still left, 0–1. */
  left?: number;
  supply: Supply;
  refill?: RefillRequest;
}

const rise = (i: number) => ({ '--cc-stagger-index': i }) as CSSProperties;
const fmt = (d: Date, timeZone: string | undefined, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone, ...o }).format(d);
const shortDay = (d: Date, timeZone?: string) => fmt(d, timeZone, { weekday: 'short', month: 'short', day: 'numeric' });
const monthDay = (d: Date, timeZone?: string) => fmt(d, timeZone, { month: 'short', day: 'numeric' });

function view(med: PortalMedication, refills: RefillRequest[], now: Date, timeZone?: string): MedView {
  const parts = dosageParts(med.dosage);
  const v: MedView = { med, ...parts, supply: 'ok', refill: currentRefill(med, refills) };
  if (med.runsOutAt && isCurrentMedication(med)) {
    const out = calendarNoon(med.runsOutAt, timeZone);
    const start = Date.parse(med.orderedAt);
    v.runsOut = out;
    v.daysLeft = calendarDaysBetween(now, out, timeZone);
    v.supply = v.daysLeft < 0 ? 'out' : v.daysLeft <= 7 ? 'soon' : 'ok';
    if (!Number.isNaN(start) && out.getTime() > start) {
      v.left = Math.min(1, Math.max(0, (out.getTime() - now.getTime()) / (out.getTime() - start)));
    }
  }
  return v;
}

/** "Runs out in 5 days", "Runs out tomorrow", "Ran out Oct 12". */
function runOutPhrase(v: MedView, timeZone?: string): string {
  if (!v.runsOut || v.daysLeft === undefined) return '';
  if (v.daysLeft < 0) return `Ran out ${monthDay(v.runsOut, timeZone)}`;
  if (v.daysLeft === 0) return 'Runs out today';
  if (v.daysLeft === 1) return 'Runs out tomorrow';
  return `Runs out in ${v.daysLeft} days`;
}

const REFILL_STATUS: Record<string, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Refill requested', variant: 'info' },
  approved: { label: 'Refill approved', variant: 'success' },
  denied: { label: 'Refill declined', variant: 'error' },
};

function RefillStatus({ refill }: { refill: RefillRequest }) {
  const s = REFILL_STATUS[refill.status] ?? { label: `Refill ${refill.status}`, variant: 'default' as const };
  return (
    <Badge variant={s.variant} dot>
      {s.label}
    </Badge>
  );
}

/** A 6px track of the supply left; amber within a week, coral once it has run out. */
function SupplyTrack({ v, className }: { v: MedView; className?: string }) {
  if (v.left === undefined) return null;
  return (
    <span className={clsx('cc-track', 'portal-med-track', `portal-med-track--${v.supply}`, className)} aria-hidden>
      <span className="cc-track__fill" style={{ width: `${Math.max(v.supply === 'out' ? 0 : 4, v.left * 100)}%` }} />
    </span>
  );
}

function Who({ v }: { v: MedView }) {
  if (!v.med.prescriber) return null;
  return (
    <span className="portal-med__who">
      <PersonAvatar name={v.med.prescriber} size="sm" tone="frontdesk" photo />
      {v.med.prescriber}
    </span>
  );
}

/** The page's one sentence: how many medications, and the next one to run out, softer. */
function Headline({ current, lead, timeZone }: { current: MedView[]; lead?: MedView; timeZone?: string }) {
  if (current.length === 0) {
    return (
      <>
        No medications on file.{' '}
        <span className="portal-meds__headline-soft">Prescriptions from your visits will show up here.</span>
      </>
    );
  }
  const count = `You take ${current.length} medication${current.length === 1 ? '' : 's'}.`;
  if (!lead?.runsOut) return <>{count}</>;
  const day = shortDay(lead.runsOut, timeZone);
  let soft = `${lead.med.medication} runs out ${day}.`;
  if (lead.supply === 'out') soft = `${lead.med.medication} ran out ${day}.`;
  if (lead.refill?.status === 'pending') {
    const who = lead.med.prescriber ? shortClinicianName(lead.med.prescriber) : 'your care team';
    soft = `Your ${lead.med.medication.toLowerCase()} refill is with ${who}.`;
  }
  return (
    <>
      {count} <span className="portal-meds__headline-soft">{soft}</span>
    </>
  );
}

/** Request refill, busy while it is sent; afterwards the status pill takes its place. */
function RefillButton({
  v,
  size,
  variant,
  onRequestRefill,
}: {
  v: MedView;
  size: 'sm' | 'md' | 'lg';
  variant: 'primary' | 'secondary';
  onRequestRefill: MedicationsOverviewProps['onRequestRefill'];
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size={size}
      variant={variant}
      loading={busy}
      disabled={busy}
      icon={size !== 'sm' ? <PortalIcon name="refill" className="portal-meds__button-icon" /> : undefined}
      onClick={async () => {
        setBusy(true);
        try {
          await onRequestRefill(v.med);
        } catch {
          // The page reports the failure; the button comes back so the patient can try again.
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? 'Sending…' : 'Request refill'} <span className="portal-sr-only">for {v.med.medication}</span>
    </Button>
  );
}

/** The medication that runs out soonest, with its supply and the one action that matters. */
function LeadCard({
  v,
  timeZone,
  onRequestRefill,
  onRefillForm,
}: {
  v: MedView;
  timeZone?: string;
  onRequestRefill: MedicationsOverviewProps['onRequestRefill'];
  onRefillForm?: MedicationsOverviewProps['onRefillForm'];
}) {
  const titleId = useId();
  const pending = v.refill?.status === 'pending';
  return (
    <section
      className={clsx('portal-med-lead', `portal-med-lead--${v.supply}`, 'cc-rise')}
      style={rise(1)}
      aria-labelledby={titleId}
    >
      <div className="portal-med-lead__main">
        <p className="portal-med-lead__label">{v.supply === 'out' ? 'Ran out' : 'Runs out soonest'}</p>
        <h2 id={titleId} className="portal-med-lead__title">
          {v.med.medication}
          {v.strength && ' '}
          {v.strength && <span className="portal-med-lead__strength">{v.strength}</span>}
        </h2>
        {v.sig && <p className="portal-med-lead__sig">{v.sig}</p>}
        <dl className="portal-med-lead__facts">
          {v.med.prescriber && (
            <div>
              <dt>Prescribed by</dt>
              <dd>
                <Who v={v} />
              </dd>
            </div>
          )}
          {v.med.pharmacy && (
            <div>
              <dt>Pharmacy</dt>
              <dd>{v.med.pharmacy}</dd>
            </div>
          )}
          {v.refillsLeft !== undefined && (
            <div>
              <dt>Refills left</dt>
              <dd>{v.refillsLeft === 0 ? 'None' : v.refillsLeft}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className="portal-med-lead__supply">
        {v.runsOut && (
          <>
            <p className="portal-med-lead__date">
              <time dateTime={v.med.runsOutAt}>{shortDay(v.runsOut, timeZone)}</time>
            </p>
            <p className={clsx('portal-med-lead__when', `portal-med-lead__when--${v.supply}`)}>
              {runOutPhrase(v, timeZone)}
            </p>
            <SupplyTrack v={v} className="portal-med-lead__track" />
          </>
        )}
        <div className="portal-med-lead__actions">
          {pending ? (
            <p className="portal-med-lead__requested">
              <RefillStatus refill={v.refill!} />
              <span className="portal-med-lead__requested-on">
                Sent {monthDay(new Date(v.refill!.requestedAt), timeZone)} to {v.med.prescriber ?? 'your care team'}
              </span>
            </p>
          ) : (
            <RefillButton v={v} size="lg" variant="primary" onRequestRefill={onRequestRefill} />
          )}
          {onRefillForm && !pending && (
            <button type="button" className="portal-meds__text-action" onClick={() => onRefillForm(v.med)}>
              Change pharmacy or add a note
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** A current medication as a row: what and how, who wrote it and where it's filled, supply, refill. */
function MedRow({
  v,
  timeZone,
  onRequestRefill,
}: {
  v: MedView;
  timeZone?: string;
  onRequestRefill: MedicationsOverviewProps['onRequestRefill'];
}) {
  const titleId = useId();
  return (
    <li className="portal-med-row" aria-labelledby={titleId}>
      <div className="portal-med-row__main">
        <h3 id={titleId} className="portal-med-row__title">
          {v.med.medication}
          {v.strength && ' '}
          {v.strength && <span className="portal-med-row__strength">{v.strength}</span>}
        </h3>
        {v.sig && <p className="portal-med-row__sig">{v.sig}</p>}
      </div>
      <p className="portal-med-row__meta">
        <Who v={v} />
        {v.med.pharmacy && (
          <span className="portal-med-row__pharmacy">
            <PortalIcon name="pin" className="portal-med-row__icon" />
            {v.med.pharmacy}
          </span>
        )}
      </p>
      <div className="portal-med-row__supply">
        {v.runsOut ? (
          <>
            <p className={clsx('portal-med-row__date', `portal-med-row__date--${v.supply}`)}>
              {v.supply === 'out' ? 'Ran out' : 'Runs out'}{' '}
              <time dateTime={v.med.runsOutAt}>{monthDay(v.runsOut, timeZone)}</time>
            </p>
            <SupplyTrack v={v} />
          </>
        ) : (
          <p className="portal-med-row__date">No run-out date</p>
        )}
      </div>
      <div className="portal-med-row__refill">
        {v.refill ? (
          <RefillStatus refill={v.refill} />
        ) : (
          <RefillButton v={v} size="sm" variant="secondary" onRequestRefill={onRequestRefill} />
        )}
      </div>
    </li>
  );
}

/**
 * Medications in the home page's language: one sentence with the count and the next run-out, the
 * medication that runs out soonest as the lead card with Request refill, the rest as rows, and
 * past prescriptions folded away underneath.
 */
export function MedicationsOverview({
  medications,
  refills,
  loading,
  now,
  timeZone,
  onRequestRefill,
  onRefillForm,
}: MedicationsOverviewProps) {
  const today = resolveNow(now);
  const all = uniqueMedications(medications).map((m) => view(m, refills, today, timeZone));
  const current = all.filter((v) => isCurrentMedication(v.med));
  const past = all.filter((v) => !isCurrentMedication(v.med));
  const byRunOut = current.filter((v) => v.runsOut).sort((a, b) => a.runsOut!.getTime() - b.runsOut!.getTime());
  const lead = byRunOut[0];
  const rest = [...byRunOut.slice(1), ...current.filter((v) => !v.runsOut)];
  const restId = useId();
  const pastId = useId();

  if (loading) {
    return (
      <div className="portal-meds" aria-busy>
        <div className="portal-meds__head">
          <h1 className="portal-sr-only">Medications</h1>
          <Skeleton width="min(30rem, 80vw)" height={40} />
        </div>
        <Skeleton height={220} className="portal-meds__skeleton" />
      </div>
    );
  }

  return (
    <div className="portal-meds">
      <div className="portal-meds__head">
        <h1 className="portal-meds__headline cc-rise">
          <Headline current={current} lead={lead} timeZone={timeZone} />
        </h1>
      </div>

      {lead && <LeadCard v={lead} timeZone={timeZone} onRequestRefill={onRequestRefill} onRefillForm={onRefillForm} />}

      {rest.length > 0 && (
        <section className="portal-meds__group cc-rise" style={rise(2)} aria-labelledby={restId}>
          <h2 id={restId} className="portal-meds__title">
            {lead ? 'Also taking' : 'Your medications'}
          </h2>
          <ul className="portal-med-rows">
            {rest.map((v) => (
              <MedRow key={v.med.id} v={v} timeZone={timeZone} onRequestRefill={onRequestRefill} />
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section className="portal-meds__group cc-rise" style={rise(3)} aria-labelledby={pastId}>
          <details className="portal-meds__past">
            <summary className="portal-meds__past-summary">
              <h2 id={pastId} className="portal-meds__title">
                Past medications
              </h2>
              <span className="portal-meds__past-count">{past.length}</span>
              <span className="portal-meds__past-chevron" aria-hidden />
            </summary>
            <ul className="portal-med-rows portal-med-rows--past">
              {past.map((v) => (
                <li key={v.med.id} className="portal-med-past">
                  <p className="portal-med-past__title">
                    {v.med.medication}
                    {v.strength && ' '}
                    {v.strength && <span className="portal-med-row__strength">{v.strength}</span>}
                  </p>
                  <p className="portal-med-past__meta">
                    Prescribed {monthDay(new Date(v.med.orderedAt), timeZone)}
                    {v.med.prescriber ? ` by ${v.med.prescriber}` : ''}
                  </p>
                  <Badge variant="default">{v.med.status === 'completed' ? 'Course finished' : 'Stopped'}</Badge>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
    </div>
  );
}
