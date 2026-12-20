import clsx from 'clsx';
import type { TimeSlot } from '@careconnect/api-client';
import { resolveNow, type NowInput } from '../lib/time';
import { PortalIcon } from './PortalIcon';
import '../styles/shared.css';
import './TimeSlotPicker.css';

export interface TimeSlotPickerProps {
  slots: TimeSlot[];
  selectedId?: string;
  onSelect: (slot: TimeSlot) => void;
  /**
   * Slots that start before this instant are never offered. Leave it out for the real clock;
   * stories pass a fixed time so the same slots show on every run.
   */
  now?: NowInput;
  /** IANA time zone for day columns and times. Defaults to the browser's zone. */
  timeZone?: string;
}

/**
 * Bookable times as a day-by-day board: each day is a rounded panel headed by its date, each open
 * time a pill with the clinician under it. Past and unavailable slots are never offered.
 */
export function TimeSlotPicker({ slots, selectedId, onSelect, now, timeZone }: TimeSlotPickerProps) {
  const cutoff = resolveNow(now).getTime();
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone, ...o });
  const dayKey = fmt({ year: 'numeric', month: '2-digit', day: '2-digit' });
  const weekday = fmt({ weekday: 'short' });
  const date = fmt({ month: 'short', day: 'numeric' });
  const longDay = fmt({ weekday: 'long', month: 'long', day: 'numeric' });
  const time = fmt({ hour: 'numeric', minute: '2-digit' });

  const days = new Map<string, { start: Date; slots: TimeSlot[] }>();
  [...slots]
    .filter((s) => s.available && new Date(s.startTime).getTime() > cutoff)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .forEach((s) => {
      const d = new Date(s.startTime);
      const k = dayKey.format(d);
      if (!days.has(k)) days.set(k, { start: d, slots: [] });
      days.get(k)!.slots.push(s);
    });

  if (days.size === 0) {
    return (
      <div className="time-slot-empty">
        <p className="time-slot-empty__title">No open times right now</p>
        <p className="time-slot-empty__body">Check back later, or call the clinic to book.</p>
      </div>
    );
  }

  return (
    <div className="time-slot-board" style={{ ['--days' as string]: days.size }}>
      {[...days.entries()].map(([k, day]) => {
        const headingId = `day-${k.replace(/\//g, '-')}`;
        return (
          <section key={k} className="time-slot-day" aria-labelledby={headingId}>
            <h2 id={headingId} className="time-slot-day__title">
              <span className="portal-sr-only">{longDay.format(day.start)}</span>
              <span aria-hidden className="time-slot-day__weekday">
                {weekday.format(day.start)}
              </span>
              <span aria-hidden className="time-slot-day__date">
                {date.format(day.start)}
              </span>
            </h2>
            <ul className="time-slot-day__slots">
              {day.slots.map((slot) => {
                const selected = slot.id === selectedId;
                const parts = time.formatToParts(new Date(slot.startTime));
                const clock = parts
                  .filter((p) => p.type !== 'dayPeriod')
                  .map((p) => p.value)
                  .join('')
                  .trim();
                const period = parts.find((p) => p.type === 'dayPeriod')?.value;
                return (
                  <li key={slot.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      className={clsx('time-slot', selected && 'time-slot--selected')}
                      onClick={() => onSelect(slot)}
                    >
                      <span className="time-slot__text">
                        <span className="time-slot__time">
                          {clock}
                          {/* The space sits outside the span: accessible-name algorithms trim each
                              inline child, so a space inside it would read as "11:00AM". */}
                          {period && ' '}
                          {period && <span className="time-slot__period">{period}</span>}
                        </span>
                        <span className="time-slot__provider">{slot.provider}</span>
                      </span>
                      <span className="time-slot__tick" aria-hidden>
                        {selected && <PortalIcon name="check" className="time-slot__check" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
