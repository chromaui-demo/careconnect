import clsx from 'clsx';
import { AreaPictogram, CARE_AREAS, type CareArea } from '@careconnect/design-system';
import './Timeline.css';

export interface TimelineEvent {
  id: string;
  /** Display text, e.g. "2:14 PM" or "Yesterday". */
  time: string;
  /** Machine-readable time (ISO 8601). When every event has one, the timeline orders itself newest first. */
  dateTime?: string;
  title: string;
  description?: string;
  variant?: 'default' | 'clinical' | 'system';
  /** Area of care that owns the event; its plate marks the event. Defaults from `variant`. */
  area?: CareArea;
}

export interface TimelineProps {
  /** Newest first. Events with `dateTime` are sorted newest first regardless of the order given. */
  events: TimelineEvent[];
  /** Tag the newest event "Latest". */
  markLatest?: boolean;
}

const VARIANT_AREA: Record<NonNullable<TimelineEvent['variant']>, CareArea | null> = {
  default: 'frontdesk',
  clinical: 'clinical',
  system: null,
};

function newestFirst(events: TimelineEvent[]): TimelineEvent[] {
  if (!events.every((e) => e.dateTime)) return events;
  return [...events].sort((a, b) => new Date(b.dateTime!).getTime() - new Date(a.dateTime!).getTime());
}

/** Visit history as a signed list: each event carries its area's plate, newest first. */
export function Timeline({ events, markLatest = true }: TimelineProps) {
  const ordered = newestFirst(events);
  return (
    <ol className="cc-timeline">
      {ordered.map((event, i) => {
        const area = event.area ?? VARIANT_AREA[event.variant ?? 'default'];
        return (
          <li
            key={event.id}
            className={clsx(
              'cc-timeline__item',
              event.variant && `cc-timeline__item--${event.variant}`,
              area ? `cc-timeline__item--${area}` : 'cc-timeline__item--none',
            )}
          >
            <span className="cc-timeline__marker" aria-hidden>
              {area ? <AreaPictogram area={area} size={14} /> : <span className="cc-timeline__system-dot" />}
            </span>
            <div className="cc-timeline__content">
              <div className="cc-timeline__meta">
                <time dateTime={event.dateTime}>{event.time}</time>
                {area && <span className="cc-timeline__area">{CARE_AREAS[area].label}</span>}
                {markLatest && i === 0 && <span className="cc-timeline__badge">Latest</span>}
              </div>
              <p className="cc-timeline__title">{event.title}</p>
              {event.description && <p className="cc-timeline__description">{event.description}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
