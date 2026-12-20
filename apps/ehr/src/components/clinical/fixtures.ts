import type { Appointment, Patient } from '@careconnect/api-client';

/**
 * Synthetic tracking-board day for stories. Every time is relative to BOARD_NOW, so waits, ages
 * and the clock are identical on every run. Names, MRNs and phone numbers are fictional.
 */
export const BOARD_NOW = new Date('2026-12-17T09:41:00');
export const BOARD_TODAY = '2026-12-17';

const at = (hh: number, mm: number) => new Date(2026, 11, 17, hh, mm).toISOString();

let seq = 0;
function patient(firstName: string, lastName: string, dateOfBirth: string, gender: Patient['gender']): Patient {
  seq += 1;
  return {
    id: `p-${seq}`,
    mrn: `CC-${String(4180 + seq * 37).padStart(6, '0')}`,
    firstName,
    lastName,
    dateOfBirth,
    gender,
    phone: `(555) 01${seq}-20${String(seq).padStart(2, '0')}`,
    email: `${firstName.toLowerCase()}@se-tools.net`,
  };
}

function visit(id: string, p: Patient, fields: Omit<Appointment, 'id' | 'patient' | 'patientId'>): Appointment {
  return { id, patient: p, patientId: p.id, ...fields };
}

export const boardAppointments: Appointment[] = [
  visit('v-1', patient('Maria', 'Gonzalez', '1963-04-11', 'female'), {
    status: 'in-office',
    serviceMode: 'in-person',
    reasonForVisit: 'Blood pressure follow-up',
    scheduledTime: at(9, 0),
    checkInTime: at(8, 54),
    location: 'Main Clinic',
    provider: 'Dr. Maya Chen',
    visitType: 'Follow-up',
  }),
  visit('v-2', patient('James', "O'Connor", '1986-09-02', 'male'), {
    status: 'in-office',
    serviceMode: 'in-person',
    reasonForVisit: 'Sore throat and fever, 3 days',
    scheduledTime: at(9, 15),
    checkInTime: at(9, 19),
    location: 'Urgent Care West',
    provider: 'Dr. Samuel Okafor',
    visitType: 'Urgent Care',
  }),
  visit('v-3', patient('Alice', 'Smith', '1992-03-14', 'female'), {
    status: 'in-office',
    serviceMode: 'virtual',
    reasonForVisit: 'Sinus pressure',
    scheduledTime: at(9, 30),
    checkInTime: at(9, 33),
    location: 'Main Clinic',
    provider: 'Dr. Maya Chen',
    visitType: 'Virtual Visit',
  }),
  visit('v-4', patient('Robert', 'Johnson', '1959-01-27', 'male'), {
    status: 'prebooked',
    serviceMode: 'in-person',
    reasonForVisit: 'A1C review',
    scheduledTime: at(10, 0),
    location: 'Main Clinic',
    provider: 'Dr. Samuel Okafor',
    visitType: 'Follow-up',
  }),
  visit('v-5', patient('Grace', 'Whitfield', '1981-07-30', 'female'), {
    status: 'prebooked',
    serviceMode: 'in-person',
    reasonForVisit: 'Annual physical',
    scheduledTime: at(10, 15),
    location: 'Main Clinic',
    provider: 'Unassigned',
    visitType: 'Annual Physical',
  }),
  visit('v-6', patient('Diana', 'Brown', '1975-11-05', 'female'), {
    status: 'completed',
    serviceMode: 'in-person',
    reasonForVisit: 'Medication refill',
    scheduledTime: at(8, 15),
    checkInTime: at(8, 9),
    location: 'Main Clinic',
    provider: 'Dr. Maya Chen',
    visitType: 'Follow-up',
  }),
];

/** CC-103: a long synthetic name in the queue. */
export const longNameAppointment: Appointment = visit(
  'v-long',
  patient('Maximiliana Alexandrina', 'Featherstonehaugh-Vanderberg-Okonkwo', '1990-06-21', 'female'),
  {
    status: 'in-office',
    serviceMode: 'in-person',
    reasonForVisit: 'Persistent cough and wheeze after a recent respiratory infection',
    scheduledTime: at(9, 45),
    checkInTime: at(9, 36),
    location: 'Main Clinic',
    provider: 'Dr. Maya Chen',
    visitType: 'Urgent Care',
  },
);
