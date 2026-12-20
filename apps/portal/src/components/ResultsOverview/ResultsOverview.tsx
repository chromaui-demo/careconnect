import clsx from 'clsx';
import { useId, type CSSProperties } from 'react';
import type { PortalLabResult } from '@careconnect/api-client';
import { Badge, Button, Skeleton } from '@careconnect/design-system';
import { PersonAvatar } from '../PersonAvatar';
import { PortalIcon } from '../PortalIcon';
import { shortClinicianName } from '../../lib/clinicians';
import { STANDING_LABEL, rangeScale, rangeStanding, rangeText, testInSentence, valueWithUnit } from '../../lib/results';
import { calendarDaysBetween, resolveNow, type NowInput } from '../../lib/time';
import './ResultsOverview.css';

/** A clinician's note about the newest result: their latest message in the thread about it. */
export interface ResultNote {
  providerName: string;
  body: string;
  /** When they wrote it (ISO). */
  at: string;
  /** The conversation to answer in, when there is one. */
  threadId?: string;
}

export interface ResultsOverviewProps {
  /** Returned results, and tests still waiting on the lab (no `resultedAt`). */
  results: PortalLabResult[];
  /** The ordering clinician's note on the newest result, if they wrote one. */
  note?: ResultNote | null;
  /** Still loading: the headline waits and the lead card shows its skeleton. */
  loading?: boolean;
  /** Fixed time for stories; the page leaves it out and uses the clock. */
  now?: NowInput;
  timeZone?: string;
  onViewResult: (orderId: string) => void;
  /** Message the clinician about a result: in their thread when there is one. */
  onMessage: (to: { providerName: string; threadId?: string; testName: string }) => void;
}

/** One lab order with the values that came back for it. */
interface Order {
  orderId: string;
  testName: string;
  providerName: string;
  orderedAt: string;
  resultedAt?: string;
  values: PortalLabResult[];
}

/** A result counts as new for two weeks. */
const NEW_FOR_DAYS = 14;

const rise = (i: number) => ({ '--cc-stagger-index': i }) as CSSProperties;
const fmt = (iso: string, timeZone: string | undefined, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone, ...o }).format(new Date(iso));
const shortDay = (iso: string, timeZone?: string) =>
  fmt(iso, timeZone, { weekday: 'short', month: 'short', day: 'numeric' });
const tableDate = (iso: string, timeZone?: string) =>
  fmt(iso, timeZone, { month: 'short', day: 'numeric', year: 'numeric' });

function toOrders(results: PortalLabResult[]): Order[] {
  const byId = new Map<string, Order>();
  for (const r of results) {
    const o = byId.get(r.orderId);
    if (o) {
      o.values.push(r);
      if (r.resultedAt && (!o.resultedAt || r.resultedAt > o.resultedAt)) o.resultedAt = r.resultedAt;
    } else {
      byId.set(r.orderId, {
        orderId: r.orderId,
        testName: r.testName,
        providerName: r.providerName,
        orderedAt: r.orderedAt,
        resultedAt: r.resultedAt,
        values: [r],
      });
    }
  }
  return [...byId.values()];
}

/** A clinician's note, trimmed to a few sentences, split into its paragraphs. */
function noteParagraphs(body: string, max = 420): string[] {
  let t = body.trim();
  if (t.length > max) t = `${t.slice(0, t.lastIndexOf(' ', max)).replace(/[,.;:]$/, '')}…`;
  return t
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** The page's one sentence: what came back and who wrote about it, the second clause softer. */
function Headline({
  lead,
  isNew,
  note,
  pending,
  timeZone,
}: {
  lead?: Order;
  isNew: boolean;
  note?: ResultNote | null;
  pending: Order[];
  timeZone?: string;
}) {
  if (!lead && pending.length > 0) {
    return (
      <>
        Your {testInSentence(pending[0].testName)} isn’t back yet.{' '}
        <span className="portal-results__headline-soft">It will show up here when the lab sends it.</span>
      </>
    );
  }
  if (!lead) {
    return (
      <>
        No results yet.{' '}
        <span className="portal-results__headline-soft">Lab work from your visits will show up here.</span>
      </>
    );
  }
  if (!isNew) {
    return (
      <>
        No new results.{' '}
        <span className="portal-results__headline-soft">
          Your latest, {testInSentence(lead.testName)}, came back{' '}
          {fmt(lead.resultedAt!, timeZone, { month: 'short', day: 'numeric' })}.
        </span>
      </>
    );
  }
  return (
    <>
      Your {testInSentence(lead.testName)} is back.{' '}
      <span className="portal-results__headline-soft">
        {note ? `${shortClinicianName(note.providerName)} added a note.` : `Ordered by ${lead.providerName}.`}
      </span>
    </>
  );
}

/** The value against its range: a mint band for the range and a marker for the value. */
function RangeBar({ r }: { r: PortalLabResult }) {
  const scale = rangeScale(r);
  if (!scale) return null;
  const standing = rangeStanding(r);
  return (
    <span className={clsx('portal-range', standing !== 'in' && 'portal-range--out')} aria-hidden>
      <span
        className="portal-range__band"
        style={{ left: `${scale.bandFrom}%`, width: `${scale.bandTo - scale.bandFrom}%` }}
      />
      <span className="portal-range__marker" style={{ left: `${scale.at}%` }} />
    </span>
  );
}

function Flag({ r }: { r: PortalLabResult }) {
  const standing = rangeStanding(r);
  return (
    <Badge variant={standing === 'in' ? 'success' : 'warning'} dot>
      {STANDING_LABEL[standing]}
    </Badge>
  );
}

/** The newest result: its values against their ranges, the clinician's note, and how to answer. */
function LeadCard({
  order,
  isNew,
  note,
  timeZone,
  onViewResult,
  onMessage,
}: {
  order: Order;
  isNew: boolean;
  note?: ResultNote | null;
  timeZone?: string;
  onViewResult: ResultsOverviewProps['onViewResult'];
  onMessage: ResultsOverviewProps['onMessage'];
}) {
  const titleId = useId();
  const who = note?.providerName ?? order.providerName;
  return (
    <section className="portal-result-lead cc-rise" style={rise(1)} aria-labelledby={titleId}>
      <div className="portal-result-lead__main">
        <p className="portal-result-lead__label">{isNew ? 'New result' : 'Latest result'}</p>
        <h2 id={titleId} className="portal-result-lead__title">
          {order.testName}
        </h2>
        <p className="portal-result-lead__meta">
          Back {shortDay(order.resultedAt!, timeZone)} · Ordered by {order.providerName}
        </p>
        <ul className="portal-result-lead__values">
          {order.values.map((r) => {
            const range = rangeText(r);
            return (
              <li key={r.resultId ?? r.orderId} className="portal-result-value">
                <p className="portal-result-value__figure">
                  <span className="portal-result-value__number">{r.resultValue ?? '—'}</span>
                  {r.resultUnit && <span className="portal-result-value__unit"> {r.resultUnit}</span>}
                </p>
                <Flag r={r} />
                <RangeBar r={r} />
                {range && (
                  <p className="portal-result-value__range">Range: {range.charAt(0).toLowerCase() + range.slice(1)}</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="portal-result-lead__aside">
        {note ? (
          <figure className="portal-result-note">
            <figcaption className="portal-result-note__who">
              <PersonAvatar name={note.providerName} size="md" tone="messages" photo />
              <span>
                <span className="portal-result-note__name">{note.providerName}</span>
                <span className="portal-result-note__when">Note from {shortDay(note.at, timeZone)}</span>
              </span>
            </figcaption>
            <blockquote className="portal-result-note__quote">
              {noteParagraphs(note.body).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </blockquote>
          </figure>
        ) : (
          <p className="portal-result-note__none">
            {shortClinicianName(order.providerName)} hasn’t added a note yet. You can ask about this result.
          </p>
        )}
        <div className="portal-result-lead__actions">
          <Button
            variant="primary"
            icon={<PortalIcon name="chat" className="portal-results__button-icon" />}
            onClick={() => onMessage({ providerName: who, threadId: note?.threadId, testName: order.testName })}
          >
            Message {shortClinicianName(who)}
          </Button>
          <Button variant="secondary" onClick={() => onViewResult(order.orderId)}>
            View details
          </Button>
        </div>
      </div>
    </section>
  );
}

/** Older results, one group per test so a value sits next to the ones before it. */
function TestGroup({
  name,
  orders,
  timeZone,
  onViewResult,
}: {
  name: string;
  orders: Order[];
  timeZone?: string;
  onViewResult: ResultsOverviewProps['onViewResult'];
}) {
  const id = useId();
  const rows = orders.flatMap((o) => o.values.map((r) => ({ o, r })));
  return (
    <li className="portal-result-group" aria-labelledby={id}>
      <h3 id={id} className="portal-result-group__title">
        {name}
      </h3>
      <ul className="portal-result-group__rows">
        {rows.map(({ o, r }) => (
          <li key={r.resultId ?? `${o.orderId}-${r.resultValue}`} className="portal-result-row">
            <p className="portal-result-row__date">
              <time dateTime={r.resultedAt}>{tableDate(r.resultedAt!, timeZone)}</time>
            </p>
            <p className="portal-result-row__value">{valueWithUnit(r)}</p>
            <div className="portal-result-row__flag">
              <Flag r={r} />
            </div>
            <div className="portal-result-row__action">
              <Button size="sm" variant="ghost" onClick={() => onViewResult(o.orderId)}>
                View
                <span className="portal-sr-only">
                  {' '}
                  {name}, {tableDate(r.resultedAt!, timeZone)}
                </span>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </li>
  );
}

/**
 * Results in the home page's language: one sentence on what came back and who wrote about it, the
 * newest result as the lead card (values against their ranges, the clinician's note, Message),
 * tests still at the lab, then older results grouped by test.
 */
export function ResultsOverview({
  results,
  note,
  loading,
  now,
  timeZone,
  onViewResult,
  onMessage,
}: ResultsOverviewProps) {
  const today = resolveNow(now);
  const orders = toOrders(results);
  const back = orders.filter((o) => o.resultedAt).sort((a, b) => Date.parse(b.resultedAt!) - Date.parse(a.resultedAt!));
  const pending = orders.filter((o) => !o.resultedAt).sort((a, b) => Date.parse(b.orderedAt) - Date.parse(a.orderedAt));
  const lead = back[0];
  const isNew = !!lead && calendarDaysBetween(new Date(lead.resultedAt!), today, timeZone) <= NEW_FOR_DAYS;
  const groups = new Map<string, Order[]>();
  for (const o of back.slice(1)) groups.set(o.testName, [...(groups.get(o.testName) ?? []), o]);
  const pendingId = useId();
  const earlierId = useId();

  if (loading) {
    return (
      <div className="portal-results" aria-busy>
        <div className="portal-results__head">
          <h1 className="portal-sr-only">Test results</h1>
          <Skeleton width="min(30rem, 80vw)" height={40} />
        </div>
        <Skeleton height={260} className="portal-results__skeleton" />
      </div>
    );
  }

  return (
    <div className="portal-results">
      <div className="portal-results__head">
        <h1 className="portal-results__headline cc-rise">
          <Headline lead={lead} isNew={isNew} note={note} pending={pending} timeZone={timeZone} />
        </h1>
      </div>

      {lead && (
        <LeadCard
          order={lead}
          isNew={isNew}
          note={note}
          timeZone={timeZone}
          onViewResult={onViewResult}
          onMessage={onMessage}
        />
      )}

      {pending.length > 0 && (
        <section className="portal-results__group cc-rise" style={rise(2)} aria-labelledby={pendingId}>
          <h2 id={pendingId} className="portal-results__title">
            Not back yet
          </h2>
          <ul className="portal-result-rows">
            {pending.map((o) => (
              <li key={o.orderId} className="portal-result-pending">
                <p className="portal-result-pending__title">{o.testName}</p>
                <p className="portal-result-pending__meta">
                  Ordered {shortDay(o.orderedAt, timeZone)} by {o.providerName}
                </p>
                <Badge variant="warning" dot>
                  Ordered, not back yet
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      )}

      {groups.size > 0 && (
        <section className="portal-results__group cc-rise" style={rise(3)} aria-labelledby={earlierId}>
          <h2 id={earlierId} className="portal-results__title">
            Earlier results
          </h2>
          <ul className="portal-result-rows">
            {[...groups.entries()].map(([name, list]) => (
              <TestGroup key={name} name={name} orders={list} timeZone={timeZone} onViewResult={onViewResult} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
