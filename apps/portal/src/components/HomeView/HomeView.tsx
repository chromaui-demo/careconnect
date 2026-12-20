import clsx from 'clsx';
import { useId, type CSSProperties, type ReactNode } from 'react';
import { Skeleton } from '@careconnect/design-system';
import type { AppointmentSummary } from '../AppointmentSummaryCard';
import { NextVisitSign, type VisitPaperwork } from '../NextVisitSign';
import { PersonAvatar } from '../PersonAvatar';
import { PortalIcon } from '../PortalIcon';
import { clinicianSpecialty, plainName, shortClinicianName } from '../../lib/clinicians';
import { anchorLink, type LinkRenderer } from '../../lib/links';
import { calendarDaysBetween, useNow, type NowInput } from '../../lib/time';
import '../../styles/shared.css';
import './HomeView.css';

/**
 * The newest message thread, as the inbox lists it. The inbox does not say who wrote the latest
 * message, so the timeline names the conversation ("Dr. Okafor"), not an author.
 */
export interface HomeMessage {
  threadId: string;
  subject: string;
  providerName: string;
  /** Start of the thread's latest message. */
  preview: string;
  /** ISO time of the latest activity on the thread. */
  updatedAt: string;
}

/** The newest lab result that has come back. */
export interface HomeResult {
  orderId: string;
  testName: string;
  /** The clinician who ordered it. */
  providerName: string;
  /** ISO time the result came back. */
  resultedAt: string;
}

/** A medication on file, with the state of its latest refill request, if any. */
export interface HomeMedication {
  id: string;
  name: string;
  dosage?: string;
  /** Status from the record, e.g. "active". */
  status: string;
  refill?: 'pending' | 'approved' | 'denied';
  /** ISO date the current supply runs out, when known. Puts a refill item on the timeline. */
  runsOutAt?: string;
}

/** A clinician on the patient's care team. */
export interface CareTeamMember {
  name: string;
  /** Specialty or role, sentence case. Demo clinicians fall back to their known specialty. */
  role?: string;
}

/**
 * What the home page knows about the patient's care. Each field is `undefined` while it loads and
 * `null` when there is nothing to show (none on file, or it could not be loaded): the timeline then
 * leaves that item out.
 */
export interface HomeSummary {
  unread?: number | null;
  latestMessage?: HomeMessage | null;
  /** The newest returned lab result. Its doctor's latest message is quoted with it. */
  latestResult?: HomeResult | null;
  balance?: number | null;
  /** ISO date of the newest claim on the account: "due for your Sep 14 visit". */
  lastClaimAt?: string | null;
  /** ISO date the balance is due, when the statement says. Without it the item sits last. */
  balanceDueAt?: string | null;
  medications?: HomeMedication[] | null;
  resultsToReview?: number | null;
}

export interface HomeViewProps {
  firstName?: string;
  nextVisit: AppointmentSummary | null;
  nextVisitLoading?: boolean;
  /** Intake paperwork for the next visit, when known. */
  paperwork?: VisitPaperwork | null;
  summary: HomeSummary;
  /**
   * The clinicians to show under the hero. Leave it out to list the clinicians named in the
   * summary and the next visit; pass `[]` for none.
   */
  careTeam?: CareTeamMember[];
  /** Fixed time for stories; the app leaves it out and follows the clock. */
  now?: NowInput;
  timeZone?: string;
  renderLink?: LinkRenderer;
  onViewVisit: (id: string) => void;
  onJoinVideo?: (id: string) => void;
  onReschedule?: (id: string) => void;
  onPaperwork?: (id: string) => void;
  /** Online check-in for the next in-person visit: "Check in early" leads the hero when set. */
  onCheckIn?: (id: string) => void;
  /** Directions to the clinic for the next in-person visit. */
  onDirections?: (id: string) => void;
  onBook: () => void;
  onMyVisits: () => void;
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const DAY = 86_400_000;

/** A panel's slot in the entrance sequence (50ms apart, see the design system's motion utilities). */
const rise = (i: number) => ({ '--cc-stagger-index': i }) as CSSProperties;

/** Service hue for each kind of timeline item. */
type Hue = 'results' | 'messages' | 'paperwork' | 'visit' | 'refill' | 'billing';

interface TimelineItem {
  key: string;
  /** When it happens or happened; undated items sit at the end. */
  at?: Date;
  hue: Hue;
  title: ReactNode;
  body?: ReactNode;
  /** 0–1: a progress track under the body. */
  progress?: number;
  action?: ReactNode;
}

const fmt = (d: Date, timeZone: string | undefined, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone, ...o }).format(d);

/**
 * The date column: the weekday for the coming week ("Mon 19"), otherwise the month ("Oct 16",
 * "Nov 1"), so the patient reads near things by day and far things by date.
 */
function DateCell({ at, now, timeZone }: { at?: Date; now: Date; timeZone?: string }) {
  if (!at) return <span className="portal-coming__date" aria-hidden />;
  const days = calendarDaysBetween(now, at, timeZone);
  const top = days >= 0 && days < 7 ? fmt(at, timeZone, { weekday: 'short' }) : fmt(at, timeZone, { month: 'short' });
  return (
    <time className="portal-coming__date" dateTime={at.toISOString()}>
      <span className="portal-sr-only">{fmt(at, timeZone, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
      <span aria-hidden>{top}</span>
      <b aria-hidden>{fmt(at, timeZone, { day: 'numeric' })}</b>
    </time>
  );
}

/** A clinician's first sentence or two, trimmed to fit a quote. */
function quote(text: string, max = 140): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:]$/, '')}…`;
}

const samePerson = (a?: string, b?: string) => !!a && !!b && plainName(a).toLowerCase() === plainName(b).toLowerCase();

/** Everything on the timeline, built from the patient's own data. Nothing is invented. */
function buildTimeline({
  visit,
  paperwork,
  summary,
  now,
  timeZone,
  renderLink,
  onViewVisit,
  onPaperwork,
}: {
  visit: AppointmentSummary | null;
  paperwork?: VisitPaperwork | null;
  summary: HomeSummary;
  now: Date;
  timeZone?: string;
  renderLink: LinkRenderer;
  onViewVisit: (id: string) => void;
  onPaperwork?: (id: string) => void;
}): TimelineItem[] {
  const items: TimelineItem[] = [];
  const { latestResult: result, latestMessage: message } = summary;
  const time = (d: Date) => fmt(d, timeZone, { hour: 'numeric', minute: '2-digit' });

  // A result, quoted with its doctor's latest message when the same doctor wrote one.
  const quoted = result && message && samePerson(result.providerName, message.providerName) ? message : null;
  if (result) {
    items.push({
      key: `result-${result.orderId}`,
      at: new Date(result.resultedAt),
      hue: 'results',
      title: `${result.testName} results are in`,
      body: quoted ? (
        <>
          {shortClinicianName(quoted.providerName)}: <q>{quote(quoted.preview)}</q>
        </>
      ) : (
        `Ordered by ${result.providerName}.`
      ),
      action: renderLink({
        href: `/results/${encodeURIComponent(result.orderId)}`,
        className: 'portal-coming__pill portal-coming__pill--results',
        children: 'Read results',
      }),
    });
  }
  if (message && !quoted) {
    items.push({
      key: `message-${message.threadId}`,
      at: new Date(message.updatedAt),
      hue: 'messages',
      title: `${summary.unread ? 'New message' : 'Message'} from ${shortClinicianName(message.providerName)}`,
      body: (
        <>
          {message.subject}: <q>{quote(message.preview)}</q>
        </>
      ),
      action: renderLink({
        href: `/messages/${encodeURIComponent(message.threadId)}`,
        className: 'portal-coming__pill portal-coming__pill--messages',
        children: 'Read message',
      }),
    });
  }

  if (visit) {
    const start = new Date(visit.dateTime);
    const formsLeft = paperwork ? paperwork.total - paperwork.completed : 0;
    if (paperwork && paperwork.total > 0 && formsLeft > 0) {
      // Due the day before the visit, or now when that has passed.
      const due = new Date(Math.max(start.getTime() - DAY, now.getTime()));
      const title = 'Finish your intake paperwork';
      items.push({
        key: 'paperwork',
        at: due,
        hue: 'paperwork',
        title: onPaperwork ? (
          <button type="button" className="portal-coming__title-button" onClick={() => onPaperwork(visit.id)}>
            {title}
          </button>
        ) : (
          title
        ),
        body: `${paperwork.completed} of ${paperwork.total} forms done. ${formsLeft === 1 ? 'One form' : `${formsLeft} forms`} left before your visit.`,
        progress: paperwork.completed / paperwork.total,
      });
    }
    const title = `${visit.serviceMode === 'virtual' ? 'Video visit: ' : ''}${visit.reason}, ${time(start)}`;
    items.push({
      key: `visit-${visit.id}`,
      at: start,
      hue: 'visit',
      title: (
        <button type="button" className="portal-coming__title-button" onClick={() => onViewVisit(visit.id)}>
          {title}
        </button>
      ),
      body:
        visit.serviceMode === 'virtual'
          ? `With ${visit.provider}, by video`
          : `With ${visit.provider} at ${visit.location}`,
    });
  }

  for (const m of summary.medications ?? []) {
    if (!m.runsOutAt || m.refill === 'approved') continue;
    const out = new Date(m.runsOutAt);
    const days = calendarDaysBetween(now, out, timeZone);
    if (days > 21) continue;
    const name = [m.name, m.dosage].filter(Boolean).join(' ');
    const askBy = new Date(out.getTime() - 2 * DAY);
    const askDays = calendarDaysBetween(now, askBy, timeZone);
    items.push({
      key: `refill-${m.id}`,
      at: out,
      hue: 'refill',
      title: days < 0 ? `${name} ran out` : `${name} runs out`,
      body:
        m.refill === 'pending'
          ? 'Refill requested. We’ll let you know when your pharmacy has it.'
          : m.refill === 'denied'
            ? 'Your last refill request was declined. Message your care team about next steps.'
            : askDays > 0
              ? `Request a refill by ${askDays < 7 ? fmt(askBy, timeZone, { weekday: 'long' }) : fmt(askBy, timeZone, { month: 'short', day: 'numeric' })} to avoid a gap.`
              : 'Request a refill today to avoid a gap.',
      action:
        m.refill === 'pending' ? (
          <span className="portal-coming__pill portal-coming__pill--paperwork portal-coming__pill--static">
            Refill requested
          </span>
        ) : (
          renderLink({
            href: '/medications/refill',
            className: 'portal-coming__pill portal-coming__pill--refill',
            children: 'Request refill',
          })
        ),
    });
  }

  if (summary.balance && summary.balance > 0) {
    const amount = money.format(summary.balance);
    const claim = summary.lastClaimAt
      ? fmt(new Date(summary.lastClaimAt), timeZone, { month: 'short', day: 'numeric' })
      : null;
    items.push({
      key: 'balance',
      at: summary.balanceDueAt ? new Date(summary.balanceDueAt) : undefined,
      hue: 'billing',
      title: claim ? `${amount} due for your ${claim} visit` : `${amount} balance due`,
      body: 'Your share after insurance. Pay online any time.',
      action: renderLink({
        href: '/bills',
        className: 'portal-coming__pill portal-coming__pill--ink',
        children: `Pay ${amount}`,
      }),
    });
  }

  return items.sort((a, b) => (a.at?.getTime() ?? Infinity) - (b.at?.getTime() ?? Infinity));
}

function TimelineRow({ item, now, timeZone }: { item: TimelineItem; now: Date; timeZone?: string }) {
  return (
    <li className={clsx('portal-coming__item', `portal-coming__item--${item.hue}`)}>
      <DateCell at={item.at} now={now} timeZone={timeZone} />
      <span className="portal-coming__dot" aria-hidden />
      <div className="portal-coming__text">
        <h3 className="portal-coming__title">{item.title}</h3>
        {item.body && <p className="portal-coming__body">{item.body}</p>}
        {item.progress !== undefined && (
          <span className="cc-track portal-coming__track" aria-hidden>
            <span className="cc-track__fill" style={{ width: `${Math.round(item.progress * 100)}%` }} />
          </span>
        )}
        {item.action && <div className="portal-coming__action">{item.action}</div>}
      </div>
    </li>
  );
}

/** The "Today" marker: a live dot on the rail and a line across the card, set by `now`. */
function TodayMarker({ now, timeZone }: { now: Date; timeZone?: string }) {
  return (
    <li className="portal-coming__now">
      <span className="portal-coming__date" aria-hidden />
      <span className="portal-coming__now-dot" aria-hidden>
        <span className="cc-live-dot" />
      </span>
      <span className="portal-coming__now-label">
        Today, {fmt(now, timeZone, { weekday: 'short' })} {fmt(now, timeZone, { month: 'short', day: 'numeric' })}
      </span>
    </li>
  );
}

function ComingUp({
  items,
  loading,
  now,
  timeZone,
  renderLink,
}: {
  items: TimelineItem[];
  loading: boolean;
  now: Date;
  timeZone?: string;
  renderLink: LinkRenderer;
}) {
  const headingId = useId();
  const past = items.filter((i) => i.at && i.at.getTime() < now.getTime());
  const next = items.filter((i) => !i.at || i.at.getTime() >= now.getTime());

  return (
    <section
      className="portal-coming cc-rise"
      style={rise(3)}
      aria-labelledby={headingId}
      aria-busy={loading || undefined}
    >
      <header className="portal-coming__head">
        <h2 id={headingId} className="portal-home__title">
          Coming up
        </h2>
        {renderLink({ href: '/visits', className: 'portal-home__more', children: 'All visits' })}
      </header>
      {loading ? (
        <ul className="portal-coming__list" aria-label="Loading">
          {[0, 1, 2].map((i) => (
            <li key={i} className="portal-coming__item portal-coming__item--loading">
              <span className="portal-coming__date">
                <Skeleton width={28} height={28} />
              </span>
              <span className="portal-coming__dot" aria-hidden />
              <div className="portal-coming__text">
                <Skeleton width="70%" height={18} />
                <Skeleton width="95%" height={14} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ol className="portal-coming__list cc-rise-children">
          {past.map((item) => (
            <TimelineRow key={item.key} item={item} now={now} timeZone={timeZone} />
          ))}
          <TodayMarker now={now} timeZone={timeZone} />
          {next.map((item) => (
            <TimelineRow key={item.key} item={item} now={now} timeZone={timeZone} />
          ))}
          {items.length === 0 && (
            <li className="portal-coming__empty">
              <p>You’re all caught up. Visits, results, refills and bills will show up here as they come.</p>
            </li>
          )}
        </ol>
      )}
    </section>
  );
}

/** The clinicians the summary names, in order, each once. */
function deriveCareTeam(visit: AppointmentSummary | null, summary: HomeSummary): CareTeamMember[] {
  const names = [visit?.provider, summary.latestResult?.providerName, summary.latestMessage?.providerName];
  const team: CareTeamMember[] = [];
  for (const name of names) {
    if (name && !team.some((m) => samePerson(m.name, name))) team.push({ name });
  }
  return team;
}

function CareTeam({
  team,
  loading,
  renderLink,
}: {
  team: CareTeamMember[];
  loading: boolean;
  renderLink: LinkRenderer;
}) {
  const headingId = useId();
  if (!loading && team.length === 0) return null;
  return (
    <section className="portal-team cc-rise" style={rise(2)} aria-labelledby={headingId}>
      <header className="portal-team__head">
        <h2 id={headingId} className="portal-home__title">
          Your care team
        </h2>
        {renderLink({ href: '/messages', className: 'portal-home__more', children: 'Messages' })}
      </header>
      <ul className="portal-team__list">
        {loading
          ? [0, 1, 2].map((i) => (
              <li key={i} className="portal-team__person">
                <Skeleton width={56} height={56} className="portal-team__skeleton-avatar" />
                <span className="portal-team__text">
                  <Skeleton width="80%" height={16} />
                  <Skeleton width="50%" height={14} />
                </span>
              </li>
            ))
          : team.slice(0, 3).map((m) => {
              const role = m.role ?? clinicianSpecialty(m.name) ?? 'Care team';
              return (
                <li key={m.name} className="portal-team__person">
                  <PersonAvatar name={m.name} photo tone="frontdesk" size="xl" className="portal-team__avatar" />
                  <span className="portal-team__text">
                    <span className="portal-team__name">{m.name}</span>
                    <span className="portal-team__role">{role}</span>
                    {renderLink({
                      href: '/messages/new',
                      className: 'portal-team__message',
                      children: (
                        <>
                          Message<span className="portal-sr-only"> {m.name}</span>
                        </>
                      ),
                    })}
                  </span>
                </li>
              );
            })}
      </ul>
    </section>
  );
}

/**
 * The signed-in home page: a greeting with the three things patients come to do, the next visit
 * as the hero with the care team beneath it, and a "Coming up" timeline beside them that puts the
 * patient's results, paperwork, visit, refills and bills in date order around a live Today line.
 */
export function HomeView({
  firstName,
  nextVisit,
  nextVisitLoading,
  paperwork,
  summary,
  careTeam,
  now,
  timeZone,
  renderLink = anchorLink,
  onViewVisit,
  onJoinVideo,
  onReschedule,
  onPaperwork,
  onCheckIn,
  onDirections,
  onBook,
  onMyVisits,
}: HomeViewProps) {
  const current = useNow(now, 60_000);
  const summaryLoading =
    summary.latestMessage === undefined &&
    summary.latestResult === undefined &&
    summary.medications === undefined &&
    summary.balance === undefined;
  const timelineLoading = !!nextVisitLoading || summaryLoading;
  const items = timelineLoading
    ? []
    : buildTimeline({
        visit: nextVisit,
        paperwork,
        summary,
        now: current,
        timeZone,
        renderLink,
        onViewVisit,
        onPaperwork,
      });
  const team = careTeam ?? deriveCareTeam(nextVisit, summary);
  const caughtUp = !timelineLoading && items.length === 0;

  return (
    <div className="portal-home">
      <div className="portal-home__head">
        <h1 className="portal-home__headline cc-rise">
          {firstName ? `Hi ${firstName}.` : 'Hi there.'}{' '}
          <span className="portal-home__headline-soft">
            {caughtUp ? 'You’re all caught up.' : 'Here’s what’s coming up.'}
          </span>
        </h1>
        <nav className="portal-home__quick cc-rise" style={rise(1)} aria-label="Quick actions">
          <button type="button" className="portal-home__quick-pill" onClick={onBook}>
            <PortalIcon name="plus" className="portal-home__quick-icon" />
            Book a visit
          </button>
          {renderLink({
            href: '/messages/new',
            className: 'portal-home__quick-pill',
            children: (
              <>
                <PortalIcon name="chat" className="portal-home__quick-icon" />
                Message care team
              </>
            ),
          })}
          {renderLink({
            href: '/medications/refill',
            className: 'portal-home__quick-pill',
            children: (
              <>
                <PortalIcon name="pill" className="portal-home__quick-icon" />
                Request refill
              </>
            ),
          })}
        </nav>
      </div>

      <div className="portal-home__main">
        <div className="portal-home__hero cc-rise" style={rise(1)}>
          <NextVisitSign
            appointment={nextVisit}
            loading={nextVisitLoading}
            paperwork={paperwork}
            showPaperwork={false}
            now={now}
            timeZone={timeZone}
            onViewVisit={onViewVisit}
            onJoinVideo={onJoinVideo}
            onReschedule={onReschedule}
            onPaperwork={onPaperwork}
            onCheckIn={onCheckIn}
            onDirections={onDirections}
            onBook={onBook}
            onMyVisits={onMyVisits}
          />
        </div>
        <CareTeam team={team} loading={!!nextVisitLoading && team.length === 0} renderLink={renderLink} />
      </div>

      <ComingUp items={items} loading={timelineLoading} now={current} timeZone={timeZone} renderLink={renderLink} />
    </div>
  );
}
