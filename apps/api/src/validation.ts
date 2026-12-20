import { z } from 'zod';

const identifier = z.string().trim().min(1).max(128);
const shortText = z.string().trim().max(256);
export const schedule = z.object({
  scheduledTime: z.iso.datetime({ offset: true }),
  providerId: identifier.optional(),
  locationId: identifier.optional(),
});
export const booking = schedule.extend({
  patientId: identifier.optional(),
  firstName: shortText.optional(),
  lastName: shortText.optional(),
  dateOfBirth: shortText.optional(),
  gender: shortText.optional(),
  email: shortText.optional(),
  phone: shortText.optional(),
  visitType: shortText.optional(),
  reasonForVisit: z.string().trim().min(1).max(2048),
  serviceMode: z.enum(['in-person', 'virtual']).default('in-person'),
});
export const statusChange = z.object({ status: z.enum(['prebooked', 'in-office', 'completed', 'cancelled']) });
export const reply = z.object({ body: z.string().trim().min(1).max(16000) });
export const message = reply.extend({ subject: shortText.min(1), providerId: identifier.optional() });
export const refill = z.object({
  medication: shortText.min(1),
  dosage: shortText.optional(),
  pharmacy: shortText.optional(),
  notes: z.string().max(4096).optional(),
  erxOrderId: identifier.optional(),
});
export const payment = z.object({ amount: z.number().positive(), claimId: identifier.optional() });
