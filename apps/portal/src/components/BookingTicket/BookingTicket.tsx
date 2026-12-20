import { AreaSign } from '@careconnect/design-system';
import { PersonAvatar } from '../PersonAvatar';
import { PortalIcon } from '../PortalIcon';
import { useNow, visitCountdown, visitFigures, type NowInput } from '../../lib/time';
import '../../styles/shared.css';
import './BookingTicket.css';

export interface BookingTicketProps {
  /** ISO start time of the booked visit. */
  scheduledTime: string;
  provider: string;
  /** Clinic name, or "Video visit". */
  place: string;
  reason: string;
  serviceMode: 'in-person' | 'virtual';
  /** Booking reference shown on the stub. */
  reference?: string;
  /** Fixed time for the countdown in stories; the app follows the clock. */
  now?: NowInput;
  timeZone?: string;
}

/**
 * The booking confirmation: a calm success panel with the booked time set large, the clinician
 * beside it and the details below.
 */
export function BookingTicket({
  scheduledTime,
  provider,
  place,
  reason,
  serviceMode,
  reference,
  now,
  timeZone,
}: BookingTicketProps) {
  const start = new Date(scheduledTime);
  const f = visitFigures(start, timeZone);
  const countdown = visitCountdown(start, useNow(now), timeZone);
  const virtual = serviceMode === 'virtual';
  const longDate = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'full' }).format(start);

  return (
    <article className="portal-ticket" aria-label="Booked visit">
      <header className="portal-ticket__band">
        <span className="portal-ticket__ok" aria-hidden>
          <PortalIcon name="check" className="portal-ticket__ok-icon" />
        </span>
        <span className="portal-ticket__status">Visit booked</span>
        <span className="portal-ticket__countdown">{countdown.label}</span>
      </header>
      <div className="portal-ticket__main">
        <p className="portal-ticket__when">
          <time dateTime={scheduledTime}>
            <span className="portal-sr-only">
              {longDate}, {f.time} {f.period}
            </span>
            <span className="portal-ticket__day" aria-hidden>
              {f.weekday}, {f.month} {f.day}
            </span>
            <span className="portal-ticket__time" aria-hidden>
              {f.time}
              <span className="portal-ticket__period">
                {f.period}
                {f.zone && <span className="portal-ticket__zone"> {f.zone}</span>}
              </span>
            </span>
          </time>
        </p>
        <div className="portal-ticket__who">
          <PersonAvatar name={provider} photo tone="frontdesk" size="lg" />
          <span className="portal-ticket__who-text">
            <span className="portal-ticket__provider">{provider}</span>
            <AreaSign
              area={virtual ? 'clinical' : 'frontdesk'}
              variant="tag"
              size="sm"
              label={virtual ? 'Video visit' : 'In person'}
              className="portal-ticket__type"
            />
          </span>
        </div>
      </div>
      <dl className="portal-ticket__stub">
        <div>
          <dt>Reason</dt>
          <dd>{reason}</dd>
        </div>
        <div>
          <dt>{virtual ? 'How' : 'Where'}</dt>
          <dd className="portal-ticket__place">
            {!virtual && <PortalIcon name="pin" className="portal-ticket__pin" />}
            {place}
          </dd>
        </div>
        {reference && (
          <div>
            <dt>Reference</dt>
            <dd className="portal-ticket__ref">{reference}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}
