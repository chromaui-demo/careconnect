import clsx from 'clsx';
import { useId, type CSSProperties, type ReactNode } from 'react';
import type { Appointment } from '@careconnect/api-client';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
  appointmentStatusBadge,
  formatStatusLabel,
} from '@careconnect/design-system';
import type { AppointmentSummary } from '../AppointmentSummaryCard';
import { NextVisitSign } from '../NextVisitSign';
import { PersonAvatar } from '../PersonAvatar';
import { PortalIcon } from '../PortalIcon';
import { calendarDaysBetween, resolveNow, visitFigures, type NowInput } from '../../lib/time';
import { visitPlace } from '../../lib/visit';
import './VisitsOverview.css';

export interface VisitGroups {
  /** Checked in and in the clinic now, or booked for later today. */
  today: Appointment[];
  /** Booked for a later day and not yet arrived. */
  upcoming: Appointment[];
  /** Completed, cancelled, or booked for a day that has passed. */
  past: Appointment[];
}

/**
 * Sorts visits by where they stand. Only visits on a later day that the patient has not arrived
 * for count as upcoming; a checked-in ("In office") visit is happening now and goes under Today.
 */
export function groupVisits(visits: Appointment[], now: Date, timeZone?: string): VisitGroups {
  const groups: VisitGroups = { today: [], upcoming: [], past: [] };
  for (const v of visits) {
    const days = calendarDaysBetween(now, new Date(v.scheduledTime), timeZone);
    if (v.status === 'in-office') groups.today.push(v);
    else if (v.status === 'prebooked' && days === 0) groups.today.push(v);
    else if (v.status === 'prebooked' && days > 0) groups.upcoming.push(v);
    else groups.past.push(v);
  }
  const at = (v: Appointment) => Date.parse(v.scheduledTime);
  groups.today.sort((a, b) => at(a) - at(b));
  groups.upcoming.sort((a, b) => at(a) - at(b));
  groups.past.sort((a, b) => at(b) - at(a));
  return groups;
}

export interface VisitsOverviewProps {
  appointments: Appointment[];
  /** Visits are still loading: the headline waits and the panel shows its skeleton. */
  loading?: boolean;
  /** Fixed time for stories; the page leaves it out and uses the clock. */
  now?: NowInput;
  timeZone?: string;
  onViewVisit: (id: string) => void;
  /** Opens a visit to reschedule or cancel it. Defaults to `onViewVisit`. */
  onManageVisit?: (id: string) => void;
  onBook: () => void;
  onJoinVideo?: (id: string) => void;
  onReschedule?: (id: string) => void;
  onCheckIn?: (id: string) => void;
  onDirections?: (id: string) => void;
}

const rise = (i: number) => ({ '--cc-stagger-index': i }) as CSSProperties;

function toSummary(appt: Appointment, timeZone?: string): AppointmentSummary {
  const start = new Date(appt.scheduledTime);
  return {
    id: appt.id,
    reason: appt.reasonForVisit,
    provider: appt.provider,
    serviceMode: appt.serviceMode === 'virtual' ? 'virtual' : 'in-person',
    location: visitPlace(appt),
    dateTime: appt.scheduledTime,
    dateLabel: new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'full' }).format(start),
    timeLabel: new Intl.DateTimeFormat('en-US', { timeZone, timeStyle: 'short' }).format(start),
  };
}

/** The page's one sentence: what is next and with whom, the second clause softer. */
function Headline({
  lead,
  today,
  hasPast,
  timeZone,
}: {
  lead: Appointment | undefined;
  today: boolean;
  hasPast: boolean;
  timeZone?: string;
}) {
  if (!lead) {
    return (
      <>
        Nothing booked yet.{' '}
        <span className="portal-visits__headline-soft">
          {hasPast ? 'Your past visits are below.' : 'Your visits will show up here.'}
        </span>
      </>
    );
  }
  const f = visitFigures(new Date(lead.scheduledTime), timeZone);
  const time = `${f.time}\u00a0${f.period}`;
  const with_ = <span className="portal-visits__headline-soft">with {lead.provider}.</span>;
  if (lead.status === 'in-office') {
    return (
      <>
        You’re checked in for your {time} visit {with_}
      </>
    );
  }
  if (today) {
    return (
      <>
        Your next visit is today at {time} {with_}
      </>
    );
  }
  return (
    <>
      Your next visit is {f.weekday}, {f.month} {f.day} {with_}
    </>
  );
}

/** One visit as a row: a date tile, the time and reason, who and where, its status and one action. */
function VisitRow({
  visit,
  timeZone,
  onManage,
}: {
  visit: Appointment;
  timeZone?: string;
  onManage: (id: string) => void;
}) {
  const titleId = useId();
  const start = new Date(visit.scheduledTime);
  const f = visitFigures(start, timeZone);
  const virtual = visit.serviceMode === 'virtual';
  const longDate = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'full' }).format(start);
  return (
    <li className={clsx('portal-visit-row', virtual && 'portal-visit-row--virtual')} aria-labelledby={titleId}>
      <p className="portal-visit-row__tile" aria-hidden>
        <span className="portal-visit-row__tile-month">{f.month}</span>
        <span className="portal-visit-row__tile-day">{f.day}</span>
        <span className="portal-visit-row__tile-weekday">{f.weekday}</span>
      </p>
      <p className="portal-visit-row__time">
        <time dateTime={visit.scheduledTime}>
          <span className="portal-sr-only">{longDate}, </span>
          {f.time} {f.period}
        </time>
      </p>
      <div className="portal-visit-row__main">
        <h3 id={titleId} className="portal-visit-row__title">
          {visit.reasonForVisit}
        </h3>
        <p className="portal-visit-row__meta">
          <span className="portal-visit-row__who">
            <PersonAvatar name={visit.provider} size="sm" tone="frontdesk" photo />
            {visit.provider}
          </span>
          <span className="portal-visit-row__where">
            <PortalIcon name={virtual ? 'video' : 'pin'} className="portal-visit-row__icon" />
            {visitPlace(visit)}
          </span>
        </p>
      </div>
      <div className="portal-visit-row__status">
        <Badge variant={appointmentStatusBadge(visit.status)} dot>
          {formatStatusLabel(visit.status)}
        </Badge>
      </div>
      <div className="portal-visit-row__action">
        <Button size="sm" variant="secondary" onClick={() => onManage(visit.id)}>
          {visit.status === 'in-office' ? 'View visit' : 'Manage visit'}
          <span className="portal-sr-only">: {visit.reasonForVisit}</span>
        </Button>
      </div>
    </li>
  );
}

function VisitRows({
  visits,
  timeZone,
  onManage,
}: {
  visits: Appointment[];
  timeZone?: string;
  onManage: (id: string) => void;
}) {
  return (
    <ol className="portal-visit-rows">
      {visits.map((v) => (
        <VisitRow key={v.id} visit={v} timeZone={timeZone} onManage={onManage} />
      ))}
    </ol>
  );
}

function PastTable({
  visits,
  timeZone,
  onViewVisit,
}: {
  visits: Appointment[];
  timeZone?: string;
  onViewVisit: (id: string) => void;
}) {
  const when = (iso: string) =>
    new Date(iso).toLocaleString('en-US', {
      timeZone,
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  return (
    <Card padding="none" className="portal-visits__past">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeader>Date</TableHeader>
            <TableHeader>Reason</TableHeader>
            <TableHeader>Provider</TableHeader>
            <TableHeader>Status</TableHeader>
            <TableHeader>
              <span className="portal-sr-only">Actions</span>
            </TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {visits.map((appt) => (
            <TableRow key={appt.id} clickable onClick={() => onViewVisit(appt.id)}>
              <TableCell className="portal-visits__past-date">{when(appt.scheduledTime)}</TableCell>
              <TableCell className="portal-visits__past-reason">{appt.reasonForVisit}</TableCell>
              <TableCell className="portal-visits__past-provider">{appt.provider}</TableCell>
              <TableCell>
                <Tooltip content={appt.serviceMode === 'virtual' ? 'Video visit' : 'In-clinic visit'}>
                  <Badge variant={appointmentStatusBadge(appt.status)} dot>
                    {formatStatusLabel(appt.status)}
                  </Badge>
                </Tooltip>
              </TableCell>
              <TableCell>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewVisit(appt.id);
                  }}
                >
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function Group({ title, index, children }: { title: string; index: number; children: ReactNode }) {
  const id = useId();
  return (
    <section className="portal-visits__group cc-rise" style={rise(index)} aria-labelledby={id}>
      <h2 id={id} className="portal-visits__title">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * My visits, in the home page's language: one sentence that names the next visit, that visit on
 * the evergreen panel (under Today when it is today), the rest of today and the visits coming up
 * as date rows, and a table only for past visits, newest first.
 */
export function VisitsOverview({
  appointments,
  loading,
  now,
  timeZone,
  onViewVisit,
  onManageVisit,
  onBook,
  onJoinVideo,
  onReschedule,
  onCheckIn,
  onDirections,
}: VisitsOverviewProps) {
  const { today, upcoming, past } = groupVisits(appointments, resolveNow(now), timeZone);
  const manage = onManageVisit ?? onViewVisit;
  const lead = today[0] ?? upcoming[0];
  const leadIsToday = today.length > 0;
  const comingUp = leadIsToday ? upcoming : upcoming.slice(1);
  const empty = !loading && !lead;

  const sign = (headingLevel: 2 | 3) => (
    <NextVisitSign
      variant="compact"
      headingLevel={headingLevel}
      appointment={lead ? toSummary(lead, timeZone) : null}
      loading={loading}
      checkedIn={lead?.status === 'in-office'}
      now={now}
      timeZone={timeZone}
      onViewVisit={onViewVisit}
      onJoinVideo={onJoinVideo}
      onReschedule={onReschedule}
      onCheckIn={onCheckIn}
      onDirections={onDirections}
      onBook={onBook}
    />
  );

  return (
    <div className="portal-visits">
      <div className="portal-visits__head">
        {loading ? (
          <div className="portal-visits__headline">
            <h1 className="portal-sr-only">My visits</h1>
            <Skeleton width="min(28rem, 80vw)" height={40} />
          </div>
        ) : (
          <h1 className="portal-visits__headline cc-rise">
            <Headline lead={lead} today={leadIsToday} hasPast={past.length > 0} timeZone={timeZone} />
          </h1>
        )}
        <Button
          className="portal-visits__book cc-rise"
          style={rise(1)}
          variant={empty ? 'primary' : 'secondary'}
          size="lg"
          icon={<PortalIcon name="plus" className="portal-visits__book-icon" />}
          onClick={onBook}
        >
          Book a visit
        </Button>
      </div>

      {loading && (
        <div className="cc-rise" style={rise(1)}>
          {sign(2)}
        </div>
      )}

      {!loading && leadIsToday && (
        <Group title="Today" index={1}>
          {sign(3)}
          {today.length > 1 && <VisitRows visits={today.slice(1)} timeZone={timeZone} onManage={manage} />}
        </Group>
      )}

      {!loading && lead && !leadIsToday && (
        <div className="cc-rise" style={rise(1)}>
          {sign(2)}
        </div>
      )}

      {!loading && comingUp.length > 0 && (
        <Group title="Coming up" index={2}>
          <VisitRows visits={comingUp} timeZone={timeZone} onManage={manage} />
        </Group>
      )}

      {!loading && (
        <Group title="Past visits" index={3}>
          {past.length > 0 ? (
            <PastTable visits={past} timeZone={timeZone} onViewVisit={onViewVisit} />
          ) : (
            <Card padding="lg">
              <CardContent>
                <p className="portal-muted">No past visits yet.</p>
              </CardContent>
            </Card>
          )}
        </Group>
      )}
    </div>
  );
}
