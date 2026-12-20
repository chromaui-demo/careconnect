import type { UserRole } from '@careconnect/types';

/** Roles the API lets into /api/admin (see apps/api/src/routes/auth.ts). */
export const ADMIN_ROLES: UserRole[] = ['Administrator', 'Manager', 'CustomerSupport'];

/** Roles the API treats as clinical staff (see apps/api/src/services/patient-access.ts). */
export const CLINICAL_ROLES: UserRole[] = [
  'Administrator',
  'Manager',
  'Staff',
  'Provider',
  'Clinician',
  'CustomerSupport',
];

/** Where a role starts: billing-only users have no access to the tracking board. */
export function homePathFor(role: UserRole | undefined): string {
  return role === 'Billing' ? '/billing/claims' : '/visits';
}
