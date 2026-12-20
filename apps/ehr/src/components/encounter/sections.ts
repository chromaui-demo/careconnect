import type { ExtendedChart } from '@careconnect/api-client';

export type SectionId =
  | 'hpi'
  | 'ros'
  | 'vitals'
  | 'exam'
  | 'conditions'
  | 'surgical'
  | 'hospitalization'
  | 'medications'
  | 'allergies'
  | 'immunizations'
  | 'screening'
  | 'assessment'
  | 'labs'
  | 'erx'
  | 'inhouse-meds'
  | 'nursing'
  | 'procedures'
  | 'paperwork'
  | 'scribe';

export interface SectionDef {
  id: SectionId;
  /** Short rail label. */
  label: string;
  /** Section heading. */
  title: string;
}

export interface SectionGroup {
  label: string;
  sections: SectionDef[];
}

export const SECTION_GROUPS: SectionGroup[] = [
  {
    label: 'Subjective',
    sections: [
      { id: 'hpi', label: 'HPI', title: 'History of present illness' },
      { id: 'ros', label: 'ROS', title: 'Review of systems' },
    ],
  },
  {
    label: 'Objective',
    sections: [
      { id: 'vitals', label: 'Vitals', title: 'Vital signs' },
      { id: 'exam', label: 'Exam', title: 'Physical exam' },
    ],
  },
  {
    label: 'History',
    sections: [
      { id: 'conditions', label: 'Conditions', title: 'Medical conditions' },
      { id: 'surgical', label: 'Surgical', title: 'Surgical history' },
      { id: 'hospitalization', label: 'Hospitalization', title: 'Hospitalization history' },
      { id: 'medications', label: 'Medications', title: 'Current medications' },
      { id: 'allergies', label: 'Allergies', title: 'Allergies' },
      { id: 'immunizations', label: 'Immunizations', title: 'Immunizations' },
      { id: 'screening', label: 'Screening', title: 'Screening' },
    ],
  },
  {
    label: 'Assessment & plan',
    sections: [{ id: 'assessment', label: 'Assessment & plan', title: 'Assessment and plan' }],
  },
  {
    label: 'Orders',
    sections: [
      { id: 'labs', label: 'Labs', title: 'Lab orders' },
      { id: 'erx', label: 'eRx', title: 'Prescriptions' },
      { id: 'inhouse-meds', label: 'In-house MAR', title: 'In-house medication administration' },
      { id: 'nursing', label: 'Nursing orders', title: 'Nursing orders' },
      { id: 'procedures', label: 'Procedures', title: 'Procedures' },
    ],
  },
  { label: 'Paperwork', sections: [{ id: 'paperwork', label: 'Paperwork', title: 'Patient paperwork' }] },
  { label: 'Scribe', sections: [{ id: 'scribe', label: 'AI scribe', title: 'AI scribe' }] },
];

export const ALL_SECTIONS: SectionDef[] = SECTION_GROUPS.flatMap((g) => g.sections);

export function sectionDef(id: SectionId): SectionDef {
  return ALL_SECTIONS.find((s) => s.id === id)!;
}

export function isSectionId(value: string | null): value is SectionId {
  return !!value && ALL_SECTIONS.some((s) => s.id === value);
}

/** Free-text extended chart sections and the rail section each lives in. */
export const EXTENDED_SECTIONS: Array<{ key: keyof ExtendedChart; section: SectionId; label: string; hint?: string }> =
  [
    { key: 'ros', section: 'ros', label: 'Review of systems', hint: 'Pertinent positives and negatives by system.' },
    { key: 'exam', section: 'exam', label: 'Physical exam', hint: 'Findings by system.' },
    { key: 'conditions', section: 'conditions', label: 'Medical conditions' },
    { key: 'surgicalHistory', section: 'surgical', label: 'Surgical history' },
    { key: 'hospitalization', section: 'hospitalization', label: 'Hospitalization history' },
    { key: 'screening', section: 'screening', label: 'Screening' },
    { key: 'procedures', section: 'procedures', label: 'Procedures performed' },
    { key: 'immunizations', section: 'immunizations', label: 'Immunizations' },
    { key: 'inhouseMedications', section: 'inhouse-meds', label: 'Medications administered in clinic' },
    { key: 'nursingOrders', section: 'nursing', label: 'Nursing orders' },
  ];
