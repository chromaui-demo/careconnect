import clsx from 'clsx';
import type { CSSProperties } from 'react';
import type { Appointment } from '@careconnect/api-client';
import { Badge, Button, StatCard, appointmentStatusBadge, type DataGridColumn } from '@careconnect/design-system';
import {
  ageFromDob,
  dobWithAge,
  formatClock,
  formatDay,
  formatDuration,
  fullName,
  locationLabel,
  minutesSince,
  modeLabel,
  parseTime,
  providerLabel,
  statusLabel,
  waitLevel,
} from '../frontdesk/format';
import { WaitBar } from '../frontdesk/WaitTime';
import { Initials } from '../frontdesk/Initials';
import '../../shell/page.css';
import '../frontdesk/frontdesk.css';

export const BOARD_STATUS_ORDER: Record<string, number> = { 'in-office': 0, prebooked: 1, completed: 2, cancelled: 3 };

/** Checked-in patients first, longest wait first; then the rest of the day by scheduled time. */
export function boardOrder(a: Appointment, b: Appointment) {
  const byStatus = (BOARD_STATUS_ORDER[a.status] ?? 9) - (BOARD_STATUS_ORDER[b.status] ?? 9);
  if (byStatus) return byStatus;
  if (a.status === 'in-office') {
    const at = parseTime(a.checkInTime ?? a.scheduledTime)?.getTime() ?? 0;
    const bt = parseTime(b.checkInTime ?? b.scheduledTime)?.getTime() ?? 0;
    return at - bt;
  }
  return (parseTime(a.scheduledTime)?.getTime() ?? 0) - (parseTime(b.scheduledTime)?.getTime() ?? 0);
}

function VideoGlyph() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="3" y="6" width="13" height="12" rx="2.5" />
      <path d="M16 10.5 21 7.5v9l-5-3" />
    </svg>
  );
}

/** "Room 3" from "Main Clinic · Room 3"; the location as written when it names no room. */
function shortLocation(appointment: Pick<Appointment, 'location' | 'serviceMode'>): string {
  if (appointment.serviceMode === 'virtual') return 'Video';
  const room = appointment.location?.match(/room\s*[\w-]+/i);
  return room ? room[0].replace(/^room/i, 'Room') : locationLabel(appointment);
}

export interface TrackingBoardColumnOptions {
  /** The board's clock, in ms. Pass a fixed value in stories so waits and ages never drift. */
  now: number;
  /** The patient who has waited longest: their row is tinted and their action leads. */
  nextId?: string;
  /** Show the date under each scheduled time (the board spans several days). */
  showDay?: boolean;
  checkingIn?: string[];
  onCheckIn?: (appointment: Appointment) => void;
  onStartEncounter?: (appointment: Appointment) => void;
  onJoinVideo?: (appointment: Appointment) => void;
}

/** Columns of the front-desk tracking board, shared by the page and its stories. */
export function trackingBoardColumns({
  now,
  nextId,
  showDay = false,
  checkingIn = [],
  onCheckIn,
  onStartEncounter,
  onJoinVideo,
}: TrackingBoardColumnOptions): DataGridColumn<Appointment>[] {
  const today = new Date(now);
  return [
    {
      id: 'patient',
      header: 'Patient',
      accessor: (a) => {
        const name = fullName(a.patient) || 'Unknown patient';
        const age = ageFromDob(a.patient?.dateOfBirth, today);
        const next = a.id === nextId;
        return (
          <span className={clsx('cc-board__patient', next && 'cc-board__patient--next')}>
            <Initials name={name} hueKey={a.patientId} />
            <span className="cc-board__patient-text">
              <span className="cc-board__patient-name" title={name}>
                {name}
              </span>
              {next && <span className="cc-visually-hidden">, next to be seen</span>}
              <span className="cc-board__patient-meta">
                {a.patient?.mrn && <span className="cc-board__mrn">{a.patient.mrn}</span>}
                {age != null && (
                  <span
                    className="cc-board__age"
                    title={a.patient?.dateOfBirth ? `Born ${dobWithAge(a.patient.dateOfBirth, today)}` : undefined}
                  >
                    {age} y
                  </span>
                )}
              </span>
            </span>
          </span>
        );
      },
      sortValue: (a) => `${a.patient?.lastName ?? ''} ${a.patient?.firstName ?? ''}`.toLowerCase(),
    },
    {
      id: 'scheduled',
      header: 'Scheduled',
      accessor: (a) => (
        <span className="cc-board__two-line">
          <span className="cc-board__num">{formatClock(a.scheduledTime)}</span>
          {showDay && <span className="cc-board__sub">{formatDay(a.scheduledTime, { year: 'numeric' })}</span>}
        </span>
      ),
      sortValue: (a) => parseTime(a.scheduledTime)?.toISOString() ?? '',
    },
    {
      id: 'arrived',
      header: 'Wait',
      accessor: (a) =>
        a.status === 'in-office' && a.checkInTime ? (
          <span title={`Arrived ${formatClock(a.checkInTime)}`}>
            <WaitBar since={a.checkInTime} now={now} />
          </span>
        ) : a.checkInTime && a.status !== 'prebooked' ? (
          <span className="cc-board__sub">Arrived {formatClock(a.checkInTime)}</span>
        ) : (
          <span className="cc-board__sub">Not arrived</span>
        ),
      sortValue: (a) => (a.status === 'in-office' ? -(minutesSince(a.checkInTime, now) ?? 0) : 1),
    },
    {
      id: 'visit',
      header: 'Visit',
      accessor: (a) => (
        <span className="cc-board__two-line">
          <span className="cc-board__reason">{a.reasonForVisit}</span>
          <span className="cc-board__type">
            {a.visitType && /virtual|video/i.test(a.visitType)
              ? a.visitType
              : `${a.visitType ? `${a.visitType} · ` : ''}${modeLabel(a.serviceMode)}`}
          </span>
        </span>
      ),
    },
    {
      id: 'provider',
      header: 'Provider',
      accessor: (a) => {
        const provider = providerLabel(a.provider);
        return (
          <span className="cc-board__where" title={`${provider} · ${locationLabel(a)}`}>
            <span className={clsx(provider !== a.provider && 'cc-board__sub')}>{provider}</span>
            <span className="cc-board__sub">
              {a.serviceMode === 'virtual' && <VideoGlyph />}
              {shortLocation(a)}
            </span>
          </span>
        );
      },
      sortValue: (a) => a.provider,
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (a) => (
        <Badge variant={appointmentStatusBadge(a.status)} dot>
          {statusLabel(a.status)}
        </Badge>
      ),
      sortValue: (a) => BOARD_STATUS_ORDER[a.status] ?? 9,
    },
    {
      id: 'action',
      header: 'Action',
      hideHeader: true,
      shrink: true,
      accessor: (a) => {
        const lead = a.id === nextId;
        const className = clsx('cc-board__action', lead && 'cc-board__action--lead');
        if (a.status === 'prebooked')
          return (
            <Button
              size="sm"
              variant="secondary"
              loading={checkingIn.includes(a.id)}
              onClick={() => onCheckIn?.(a)}
              className={className}
            >
              Check in
            </Button>
          );
        if (a.status === 'in-office')
          return a.serviceMode === 'virtual' ? (
            <Button size="sm" variant="secondary" onClick={() => onJoinVideo?.(a)} className={className}>
              Join video
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => onStartEncounter?.(a)} className={className}>
              Start encounter
            </Button>
          );
        return null;
      },
    },
  ];
}

export interface TrackingBoardZonesProps {
  /** Everyone checked in today, longest wait first. */
  waiting: Appointment[];
  prebookedCount: number;
  completedCount: number;
  now: number;
}

/**
 * Today at a glance as four soft panels. The longest wait leads at double width and names who is
 * waiting; it turns coral at 25 minutes, the same threshold as the wait tracks in the queue.
 */
export function TrackingBoardZones({ waiting, prebookedCount, completedCount, now }: TrackingBoardZonesProps) {
  const longest = waiting[0];
  const minutes = longest ? (minutesSince(longest.checkInTime ?? longest.scheduledTime, now) ?? 0) : null;
  const level = minutes == null ? null : waitLevel(minutes);
  const where = longest ? (longest.serviceMode === 'virtual' ? 'video visit' : shortLocation(longest)) : '';
  return (
    <div className="cc-board__zones">
      <StatCard
        className="cc-board__zone cc-board__zone--lead ehr-enter"
        style={{ '--ehr-enter-index': 0 } as CSSProperties}
        area={level === 'long' ? 'alert' : undefined}
        label="Longest wait"
        value={minutes == null ? 'No one waiting' : formatDuration(minutes)}
        delta={
          longest
            ? `${fullName(longest.patient)} · ${where}, arrived ${formatClock(longest.checkInTime)}`
            : 'Everyone checked in has been seen'
        }
      />
      <StatCard
        className="cc-board__zone ehr-enter"
        style={{ '--ehr-enter-index': 1 } as CSSProperties}
        label="In office"
        value={waiting.length}
      />
      <StatCard
        className="cc-board__zone ehr-enter"
        style={{ '--ehr-enter-index': 2 } as CSSProperties}
        label="Still to arrive"
        value={prebookedCount}
      />
      <StatCard
        className="cc-board__zone ehr-enter"
        style={{ '--ehr-enter-index': 3 } as CSSProperties}
        label="Completed"
        value={completedCount}
      />
    </div>
  );
}
