import type { Migration } from '../migrator.js';
import { migration0001ParitySchema } from './0001-parity-schema.js';
import { migration0002UsersPatientIdColumn } from './0002-users-patient-id-column.js';
import { migration0003PatientsMrn } from './0003-patients-mrn.js';
import { migration0004BillingLabsWorkflow } from './0004-billing-labs-workflow.js';
import { migration0006RealisticDemoData } from './0006-realistic-demo-data.js';
import { migration0007ErxDaysSupply } from './0007-erx-days-supply.js';
import { migration0008LabReferenceRanges } from './0008-lab-reference-ranges.js';
import { migration0009AlicePortalStory } from './0009-alice-portal-story.js';
import { migration0010ReseedLegacyDemoData } from './0010-reseed-legacy-demo-data.js';

export const MIGRATIONS: Migration[] = [
  migration0001ParitySchema,
  migration0002UsersPatientIdColumn,
  migration0003PatientsMrn,
  migration0004BillingLabsWorkflow,
  migration0006RealisticDemoData,
  migration0007ErxDaysSupply,
  migration0008LabReferenceRanges,
  migration0009AlicePortalStory,
  migration0010ReseedLegacyDemoData,
];
