import clsx from 'clsx';
import { useId, type HTMLAttributes } from 'react';
import { AreaSign, Button, Card } from '@careconnect/design-system';
import { PortalIcon } from '../PortalIcon';
import './AppointmentSummaryCard.css';

export interface AppointmentSummary {
  id: string;
  reason: string;
  /** Preformatted labels keep the caller in control of locale and time zone. */
  dateLabel: string;
  timeLabel: string;
  /** ISO date-time for the semantic time element. */
  dateTime: string;
  provider: string;
  location: string;
  serviceMode: 'in-person' | 'virtual';
}

export interface AppointmentSummaryCardProps extends HTMLAttributes<HTMLDivElement> {
  appointment: AppointmentSummary;
  onViewVisit: (id: string) => void;
  /** IANA time zone for the date tile; match the zone of the labels. Defaults to the browser's. */
  timeZone?: string;
}

/**
 * A patient-facing visit summary: a date tile on the visit type's tint, the time set large, the
 * reason and who and where, then one primary action. The action keeps its own column when there
 * is room and drops to a full-width row of its own when there is not, so long details never crowd
 * it (CC-112).
 */
export function AppointmentSummaryCard({
  appointment,
  onViewVisit,
  timeZone,
  className,
  ...props
}: AppointmentSummaryCardProps) {
  const headingId = useId();
  const virtual = appointment.serviceMode === 'virtual';
  const start = new Date(appointment.dateTime);
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone, ...o }).format(start);

  return (
    <Card
      padding="none"
      className={clsx('cc-appointment-summary', virtual && 'cc-appointment-summary--virtual', className)}
      {...props}
    >
      <section aria-labelledby={headingId} className="cc-appointment-summary__body">
        <p className="cc-appointment-summary__tile" aria-hidden>
          <span className="cc-appointment-summary__tile-weekday">{part({ weekday: 'short' })}</span>
          <span className="cc-appointment-summary__tile-day">{part({ day: 'numeric' })}</span>
          <span className="cc-appointment-summary__tile-month">{part({ month: 'short' })}</span>
        </p>
        <div className="cc-appointment-summary__main">
          <p className="cc-appointment-summary__label">
            Next visit
            <AreaSign
              area={virtual ? 'clinical' : 'frontdesk'}
              variant="tag"
              size="sm"
              label={virtual ? 'Video visit' : 'In person'}
            />
          </p>
          <p className="cc-appointment-summary__when">
            <time dateTime={appointment.dateTime}>
              <span className="cc-appointment-summary__time">{appointment.timeLabel}</span>
              <span className="cc-appointment-summary__date">{appointment.dateLabel}</span>
            </time>
          </p>
          <h3 id={headingId} className="cc-appointment-summary__title">
            {appointment.reason}
          </h3>
          <dl className="cc-appointment-summary__facts">
            <div>
              <dt>Provider</dt>
              <dd>{appointment.provider}</dd>
            </div>
            <div>
              <dt>{virtual ? 'Visit type' : 'Location'}</dt>
              <dd>{appointment.location}</dd>
            </div>
          </dl>
        </div>
        <div className="cc-appointment-summary__actions">
          <Button variant="primary" onClick={() => onViewVisit(appointment.id)}>
            View visit
            <PortalIcon name="arrowRight" className="cc-appointment-summary__arrow" />
          </Button>
        </div>
      </section>
    </Card>
  );
}
