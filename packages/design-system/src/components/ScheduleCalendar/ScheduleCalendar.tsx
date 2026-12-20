import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import type { EventContentArg } from '@fullcalendar/core';
import { useEffect, useRef } from 'react';
import type { CareArea } from '../AreaSign';
import './ScheduleCalendar.css';

export interface ScheduleEvent {
  id: string;
  title: string;
  start: string;
  end?: string;
  /** Area of care the visit belongs to. Tints the event with that area's hue and sets its text in the hue's ink. */
  area?: CareArea;
  /** Custom fill for events without an `area`. Prefer `area`. */
  backgroundColor?: string;
}

export interface ScheduleCalendarProps {
  events: ScheduleEvent[];
  initialView?: 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay';
  /** ISO date the calendar opens on; defaults to the `now` date (today). */
  initialDate?: string;
  /**
   * The current time, which places the coral "now" line and the highlighted day. Defaults to the
   * real clock. Pass a fixed value in stories and tests so snapshots do not change minute to minute.
   */
  now?: Date | string;
  height?: number | string;
  onEventClick?: (eventId: string) => void;
}

function renderEvent(arg: EventContentArg) {
  const area = arg.event.extendedProps.area as CareArea | undefined;
  const [name, detail] = arg.event.title.split(' — ');
  return (
    <div className="cc-sched-event__inner" data-area={area}>
      {arg.timeText && <span className="cc-sched-event__time">{arg.timeText}</span>}
      <span className="cc-sched-event__title">{name}</span>
      {detail && <span className="cc-sched-event__detail">{detail}</span>}
    </div>
  );
}

export function ScheduleCalendar({
  events,
  initialView = 'timeGridWeek',
  initialDate,
  now,
  height = 520,
  onEventClick,
}: ScheduleCalendarProps) {
  const ref = useRef<HTMLDivElement>(null);

  // FullCalendar renders its toolbar chevrons as role="img" with no name and
  // has no option to change that. The icons are decorative (each button has a
  // title), so hide them; re-applied whenever FullCalendar re-renders the toolbar.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const patch = () => {
      root.querySelectorAll('.fc-icon[role="img"]').forEach((icon) => {
        icon.removeAttribute('role');
        icon.setAttribute('aria-hidden', 'true');
      });
    };
    patch();
    const observer = new MutationObserver(patch);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const calendarEvents = events.map(({ area, backgroundColor, ...event }) => ({
    ...event,
    extendedProps: { area },
    classNames: ['cc-sched-event', area ? `cc-sched-event--${area}` : 'cc-sched-event--custom'],
    ...(area ? {} : { backgroundColor, borderColor: backgroundColor }),
  }));

  return (
    <div className="cc-schedule-calendar" ref={ref}>
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView={initialView}
        initialDate={initialDate}
        now={now}
        buttonText={{ today: 'Today', month: 'Month', week: 'Week', day: 'Day' }}
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay',
        }}
        height={height}
        events={calendarEvents}
        eventContent={renderEvent}
        slotMinTime="07:00:00"
        slotMaxTime="19:00:00"
        slotLabelFormat={{ hour: 'numeric', minute: '2-digit', omitZeroMinute: true, meridiem: 'short' }}
        dayHeaderFormat={{ weekday: 'short', month: 'numeric', day: 'numeric', omitCommas: true }}
        views={{ dayGridMonth: { dayHeaderFormat: { weekday: 'short' } } }}
        allDaySlot={false}
        nowIndicator
        expandRows
        eventClick={(info) => onEventClick?.(info.event.id)}
      />
    </div>
  );
}

export const sampleScheduleEvents: ScheduleEvent[] = [
  {
    id: '1',
    title: 'Alice Smith — Follow-up',
    start: '2026-08-21T09:00:00',
    end: '2026-08-21T09:30:00',
    area: 'clinical',
  },
  {
    id: '2',
    title: 'Bob Johnson — Telemed',
    start: '2026-08-21T10:00:00',
    end: '2026-08-21T10:20:00',
    area: 'clinical',
  },
  {
    id: '3',
    title: 'Charlie Williams — New patient',
    start: '2026-08-21T11:00:00',
    end: '2026-08-21T11:45:00',
    area: 'frontdesk',
  },
  {
    id: '4',
    title: 'Diana Lee — Lab review',
    start: '2026-08-22T14:00:00',
    end: '2026-08-22T14:15:00',
    area: 'labs',
  },
  {
    id: '5',
    title: 'Evelyn Park — Annual physical',
    start: '2026-08-18T08:30:00',
    end: '2026-08-18T09:30:00',
    area: 'clinical',
  },
  {
    id: '6',
    title: 'Frank Moreno — Blood draw',
    start: '2026-08-18T13:00:00',
    end: '2026-08-18T13:20:00',
    area: 'labs',
  },
  {
    id: '7',
    title: 'Grace Kim — Billing review',
    start: '2026-08-19T15:00:00',
    end: '2026-08-19T15:30:00',
    area: 'billing',
  },
  {
    id: '8',
    title: 'Henry Ortiz — Intake',
    start: '2026-08-20T08:00:00',
    end: '2026-08-20T08:40:00',
    area: 'frontdesk',
  },
  {
    id: '9',
    title: 'Isabel Chen — Follow-up',
    start: '2026-08-20T11:30:00',
    end: '2026-08-20T12:00:00',
    area: 'clinical',
  },
  {
    id: '10',
    title: 'Jamal Wright — Results call',
    start: '2026-08-21T15:30:00',
    end: '2026-08-21T15:50:00',
    area: 'labs',
  },
];
