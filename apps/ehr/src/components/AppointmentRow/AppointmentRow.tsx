import clsx from 'clsx';
import type { HTMLAttributes } from 'react';
import { Badge, type BadgeProps } from '@careconnect/design-system';
import { Button } from '@careconnect/design-system';
import { Initials } from '../frontdesk/Initials';
import './AppointmentRow.css';

const STATUS_TEXT: Record<AppointmentStatus, string> = {
  'in-office': 'In office',
  prebooked: 'Prebooked',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export type AppointmentStatus = 'in-office' | 'prebooked' | 'completed' | 'cancelled';

export interface AppointmentRowData {
  id: string;
  patientName: string;
  time: string;
  reason: string;
  provider: string;
  location: string;
  status: AppointmentStatus;
  isNext?: boolean;
}

export interface AppointmentRowProps extends HTMLAttributes<HTMLDivElement> {
  appointment: AppointmentRowData;
  onOpen?: (id: string) => void;
  onMessage?: (id: string) => void;
}

export function AppointmentRow({ appointment, onOpen, onMessage, className, ...props }: AppointmentRowProps) {
  const roomMatch = appointment.location.match(/room\s*([\w-]+)/i);
  const virtual = /telemed|video|virtual/i.test(appointment.location);
  return (
    <div className={clsx('cc-appt-row', appointment.isNext && 'cc-appt-row--next', className)} {...props}>
      <div className="cc-appt-row__inner">
        <span className="cc-appt-row__time">{appointment.time}</span>
        <Initials name={appointment.patientName} hueKey={appointment.id} className="cc-appt-row__avatar" />
        <div className="cc-appt-row__main">
          <div className="cc-appt-row__top">
            {/* CC-103: long names truncate; the title carries the full name. */}
            <strong className="cc-appt-row__name" title={appointment.patientName}>
              {appointment.patientName}
            </strong>
            {appointment.isNext && <span className="cc-appt-row__next">Next</span>}
            <Badge variant={appointment.status as BadgeProps['variant']} dot>
              {STATUS_TEXT[appointment.status] ?? appointment.status}
            </Badge>
          </div>
          <div className="cc-appt-row__meta">
            <span className="cc-appt-row__reason">{appointment.reason}</span>
            <span className="cc-appt-row__sep" aria-hidden>
              ·
            </span>
            <span>{appointment.provider}</span>
            <span className="cc-appt-row__sep" aria-hidden>
              ·
            </span>
            <span>{virtual ? 'Video visit' : roomMatch ? `Room ${roomMatch[1]}` : appointment.location}</span>
          </div>
        </div>
        {(onMessage || onOpen) && (
          <div className="cc-appt-row__actions">
            {onMessage && (
              <Button size="sm" variant="ghost" onClick={() => onMessage(appointment.id)}>
                Message
              </Button>
            )}
            {onOpen && (
              <Button size="sm" onClick={() => onOpen(appointment.id)}>
                Open
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export interface AppointmentQueueCardProps {
  title: string;
  appointments: AppointmentRowData[];
  onOpen?: (id: string) => void;
}

export function AppointmentQueueCard({ title, appointments, onOpen }: AppointmentQueueCardProps) {
  return (
    <div className="cc-appt-queue">
      <div className="cc-appt-queue__header">
        <h3 className="cc-appt-queue__title">{title}</h3>
        <span className="cc-appt-queue__count">
          {appointments.length}
          <span className="cc-visually-hidden"> {appointments.length === 1 ? 'visit' : 'visits'}</span>
        </span>
      </div>
      <div className="cc-appt-queue__list">
        {appointments.map((a) => (
          <AppointmentRow key={a.id} appointment={a} onOpen={onOpen} />
        ))}
      </div>
    </div>
  );
}

export const sampleAppointments: AppointmentRowData[] = [
  {
    id: 'a1',
    patientName: 'Alice Smith',
    time: '9:00 AM',
    reason: 'Follow-up',
    provider: 'Dr. Chen',
    location: 'Room 3',
    status: 'in-office',
    isNext: true,
  },
  {
    id: 'a2',
    patientName: 'Bob Johnson',
    time: '9:30 AM',
    reason: 'Cough',
    provider: 'Dr. Okafor',
    location: 'Telemed',
    status: 'prebooked',
  },
  {
    id: 'a3',
    patientName: 'Charlie Williams',
    time: '10:00 AM',
    reason: 'Back pain',
    provider: 'Dr. Raman',
    location: 'Room 1',
    status: 'prebooked',
  },
];

/** CC-103: a long synthetic name, for checking truncation and that both actions stay reachable. */
export const longNameAppointment: AppointmentRowData = {
  id: 'a-long',
  patientName: 'Maximiliana Alexandrina Featherstonehaugh-Vanderberg-Okonkwo',
  time: '9:45 AM',
  reason: 'Persistent cough and wheeze after a respiratory infection',
  provider: 'Dr. Chen',
  location: 'Room 4',
  status: 'in-office',
};
