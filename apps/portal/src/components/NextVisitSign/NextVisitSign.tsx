import clsx from 'clsx';
import { useId } from 'react';
import { Skeleton } from '@careconnect/design-system';
import lobbyPhoto from '../../assets/photos/clinic-lobby.jpg';
import type { AppointmentSummary } from '../AppointmentSummaryCard';
import { PortalIcon } from '../PortalIcon';
import { clinicianPhoto, clinicianSpecialty, initials } from '../../lib/clinicians';
import { useNow, visitCountdown, visitFigures, type NowInput } from '../../lib/time';
import '../../styles/shared.css';
import './NextVisitSign.css';

/** Intake paperwork for the visit: how many forms are done out of how many. */
export interface VisitPaperwork {
  completed: number;
  total: number;
}

export interface NextVisitSignProps {
  /** The earliest upcoming visit, or `null` when none is booked. */
  appointment: AppointmentSummary | null;
  /** Data is still loading: shows the panel's skeleton. */
  loading?: boolean;
  /** Intake paperwork progress for the visit, when known. */
  paperwork?: VisitPaperwork | null;
  /**
   * The current time used for the countdown. Leave it out to follow the real clock (re-read every
   * 30 seconds); stories pass a fixed instant so snapshots stay identical.
   */
  now?: NowInput;
  /** IANA time zone for the figures and the countdown. Defaults to the browser's zone. */
  timeZone?: string;
  onViewVisit: (id: string) => void;
  /** Offered for video visits that start today. */
  onJoinVideo?: (id: string) => void;
  /** Offered beside View visit when set. */
  onReschedule?: (id: string) => void;
  /** Opens the visit's paperwork; shown while forms are still to do. */
  onPaperwork?: (id: string) => void;
  /**
   * Starts online check-in for an in-person visit. When set, "Check in early" (or "Check in" on
   * the day) leads instead of View visit; open the visit from elsewhere on the page.
   */
  onCheckIn?: (id: string) => void;
  /** Opens directions to the clinic; offered for in-person visits when set. */
  onDirections?: (id: string) => void;
  /**
   * Show paperwork progress among the facts. The home page turns it off because its timeline
   * carries the paperwork item instead.
   */
  showPaperwork?: boolean;
  /**
   * The patient has checked in and the visit is under way: the chip says so in place of the
   * countdown, and only View visit is offered.
   */
  checkedIn?: boolean;
  /** `compact` is a shorter panel for a page that lists visits under it (My visits). */
  variant?: 'hero' | 'compact';
  /** Level of the chip heading, so the panel fits the page's outline. */
  headingLevel?: 2 | 3;
  onBook: () => void;
  /** Offered beside Book a visit when no visit is booked. */
  onMyVisits?: () => void;
}

/** "In 2 days" → "in 2 days", for the middle of a sentence. */
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * The home page's hero: the patient's next visit on an evergreen panel, with a live countdown,
 * the date set large, where it happens, paperwork progress, the one action that matters and the
 * clinician's portrait. With no visit booked it points to booking and to My visits instead.
 */
export function NextVisitSign({
  appointment,
  loading,
  paperwork,
  now,
  timeZone,
  onViewVisit,
  onJoinVideo,
  onReschedule,
  onPaperwork,
  onCheckIn,
  onDirections,
  showPaperwork = true,
  checkedIn = false,
  variant = 'hero',
  headingLevel = 2,
  onBook,
  onMyVisits,
}: NextVisitSignProps) {
  const headingId = useId();
  const current = useNow(now);
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  const compact = variant === 'compact' && 'portal-next--compact';

  if (loading) {
    return (
      <section
        className={clsx('portal-next portal-next--loading', compact)}
        aria-labelledby={headingId}
        aria-busy="true"
      >
        <div className="portal-next__body">
          <Heading id={headingId} className="portal-next__chip">
            Your next visit
          </Heading>
          <div className="portal-next__skeleton">
            <Skeleton width="62%" height={56} />
            <Skeleton width="80%" height={22} />
            <Skeleton width="45%" height={22} />
          </div>
        </div>
        <div className="portal-next__photo portal-next__photo--blank" aria-hidden />
      </section>
    );
  }

  if (!appointment) {
    return (
      <section className={clsx('portal-next portal-next--empty', compact)} aria-labelledby={headingId}>
        <div className="portal-next__body">
          <Heading id={headingId} className="portal-next__chip">
            <span className="portal-next__dot portal-next__dot--idle" aria-hidden />
            Your next visit
          </Heading>
          <div className="portal-next__when">
            <p className="portal-next__none">No visits booked</p>
            <p className="portal-next__hint">
              Book an in-person or video visit, or look back at the visits you’ve had.
            </p>
          </div>
          <div className="portal-next__actions">
            <button type="button" className="portal-next__button" onClick={onBook}>
              Book a visit
              <PortalIcon name="arrowRight" className="portal-next__button-icon" />
            </button>
            {onMyVisits && (
              <button type="button" className="portal-next__button portal-next__button--outline" onClick={onMyVisits}>
                My visits
              </button>
            )}
          </div>
        </div>
        <div className="portal-next__photo">
          <img src={lobbyPhoto} alt="" className="portal-next__img portal-next__img--lobby" />
        </div>
      </section>
    );
  }

  const start = new Date(appointment.dateTime);
  const figures = visitFigures(start, timeZone);
  const countdown = visitCountdown(start, current, timeZone);
  const virtual = appointment.serviceMode === 'virtual';
  const canJoin = !checkedIn && virtual && countdown.today && !!onJoinVideo;
  const canCheckIn = !checkedIn && !virtual && !countdown.started && !!onCheckIn;
  const specialty = clinicianSpecialty(appointment.provider);
  const photo = clinicianPhoto(appointment.provider);
  const longDate = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'full' }).format(start);
  const formsLeft = paperwork ? paperwork.total - paperwork.completed : 0;

  return (
    <section
      className={clsx('portal-next', (checkedIn || countdown.today) && 'portal-next--today', compact)}
      aria-labelledby={headingId}
    >
      <div className="portal-next__body">
        <Heading id={headingId} className="portal-next__chip">
          <span className="portal-next__dot" aria-hidden />
          {checkedIn ? (
            'You’re checked in'
          ) : (
            <>
              Your next visit
              <span aria-hidden> · </span>
              <span key={countdown.label} className="portal-next__countdown">
                {lower(countdown.label)}
              </span>
            </>
          )}
        </Heading>

        <p className="portal-next__when">
          <time dateTime={appointment.dateTime}>
            <span className="portal-sr-only">
              {longDate}, {figures.time} {figures.period} {figures.zone}
            </span>
            <span className="portal-next__date" aria-hidden>
              {figures.weekday}, {figures.month} {figures.day}
            </span>
            <span className="portal-next__time" aria-hidden>
              {figures.time} {figures.period}
              {figures.zone && <span className="portal-next__zone"> {figures.zone}</span>}
              <span className="portal-next__sep"> · </span>
              <span className="portal-next__reason">{appointment.reason}</span>
            </span>
          </time>
          <span className="portal-sr-only">{appointment.reason}</span>
        </p>

        <dl className="portal-next__facts">
          <div>
            <dt>With</dt>
            <dd>
              {appointment.provider}
              {specialty && `, ${specialty.toLowerCase()}`}
            </dd>
          </div>
          <div>
            <dt>{virtual ? 'How' : 'Where'}</dt>
            <dd>{appointment.location}</dd>
          </div>
          {showPaperwork && paperwork && paperwork.total > 0 && (
            <div>
              <dt>Paperwork</dt>
              <dd>
                {formsLeft === 0 ? (
                  'All done'
                ) : onPaperwork ? (
                  <button type="button" className="portal-next__link" onClick={() => onPaperwork(appointment.id)}>
                    {paperwork.completed} of {paperwork.total} done
                  </button>
                ) : (
                  `${paperwork.completed} of ${paperwork.total} done`
                )}
                <span className="portal-next__progress" aria-hidden>
                  <span style={{ width: `${(paperwork.completed / paperwork.total) * 100}%` }} />
                </span>
              </dd>
            </div>
          )}
        </dl>

        <div className="portal-next__actions">
          {canJoin && (
            <button type="button" className="portal-next__button" onClick={() => onJoinVideo!(appointment.id)}>
              <PortalIcon name="video" className="portal-next__button-icon" />
              Join video visit
            </button>
          )}
          {canCheckIn ? (
            <button type="button" className="portal-next__button" onClick={() => onCheckIn!(appointment.id)}>
              {countdown.today ? 'Check in' : 'Check in early'}
            </button>
          ) : (
            <button
              type="button"
              className={clsx('portal-next__button', canJoin && 'portal-next__button--outline')}
              onClick={() => onViewVisit(appointment.id)}
            >
              View visit
            </button>
          )}
          {onReschedule && !canJoin && !checkedIn && (
            <button
              type="button"
              className="portal-next__button portal-next__button--outline"
              onClick={() => onReschedule(appointment.id)}
            >
              Reschedule
            </button>
          )}
          {onDirections && !virtual && !checkedIn && (
            <button
              type="button"
              className="portal-next__button portal-next__button--outline"
              onClick={() => onDirections(appointment.id)}
            >
              Directions
            </button>
          )}
        </div>
      </div>

      <div className={clsx('portal-next__photo', !photo && 'portal-next__photo--initials')}>
        {photo ? (
          <img src={photo} alt="" className="portal-next__img" />
        ) : (
          <span className="portal-next__initials" aria-hidden>
            {initials(appointment.provider)}
          </span>
        )}
      </div>
    </section>
  );
}
