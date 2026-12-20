import type { Appointment } from '@careconnect/api-client';

/** Where the visit happens, in patient terms. Virtual visits have no clinic location. */
export function visitPlace(appt: Appointment): string {
  if (appt.serviceMode === 'virtual') return 'Video visit';
  return appt.location && appt.location !== 'Unknown' ? appt.location : 'Location to be confirmed';
}
