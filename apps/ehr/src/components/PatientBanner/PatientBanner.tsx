import clsx from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';
import type { AllergyEntry, AllergyStatus } from '@careconnect/types';
import { Badge } from '@careconnect/design-system';
import { Initials } from '../frontdesk/Initials';
import './PatientBanner.css';

export interface PatientBannerAllergies {
  status: AllergyStatus;
  entries: AllergyEntry[];
}

export interface PatientBannerProps extends HTMLAttributes<HTMLDivElement> {
  name: string;
  mrn: string;
  dob: string;
  age: number;
  /** Omitted from the summary line when empty. */
  sex: string;
  /** Visit status shown beside the name. Pass `null` for a chart with no visit in progress. */
  status?: 'in-office' | 'prebooked' | 'completed' | 'cancelled' | null;
  /** Overrides the status badge text, shown in sentence case. */
  statusLabel?: string;
  alerts?: string[];
  actions?: ReactNode;
  /** Heading level for the patient name. Use h1 when the banner is the page heading. */
  headingLevel?: 'h1' | 'h2';
  /** Extra summary row under the demographics, such as the visit reason. */
  details?: ReactNode;
  /**
   * Persistent allergy band. Shows recorded allergies, "No known drug
   * allergies", or a warning that allergies were never recorded. Omit to hide.
   */
  allergies?: PatientBannerAllergies;
  /** Primary coverage, e.g. "Lakeshore Health Plan · PPO". */
  insurance?: string;
  /** Primary care provider. */
  pcp?: string;
  /** A photo of the patient; initials on a soft tint stand in when there is none. */
  photo?: string;
}

function allergyText(entry: AllergyEntry) {
  const extra = [entry.reaction, entry.severity && entry.severity !== 'unknown' ? entry.severity : undefined]
    .filter(Boolean)
    .join(', ');
  return extra ? `${entry.substance} (${extra})` : entry.substance;
}

export function PatientBanner({
  name,
  mrn,
  dob,
  age,
  sex,
  status = 'in-office',
  statusLabel,
  alerts = [],
  actions,
  headingLevel = 'h2',
  details,
  allergies,
  insurance,
  pcp,
  photo,
  className,
  ...props
}: PatientBannerProps) {
  const Heading = headingLevel;
  const ids: Array<{ label: string; value: ReactNode; mono?: boolean }> = [
    { label: 'MRN', value: mrn, mono: true },
    { label: 'Born', value: `${dob} · ${age} y` },
  ];
  if (sex) ids.push({ label: 'Sex', value: sex });
  if (insurance) ids.push({ label: 'Insurance', value: insurance });
  if (pcp) ids.push({ label: 'PCP', value: pcp });
  return (
    <div className={clsx('cc-patient-banner', className)} {...props}>
      <Initials name={name} src={photo} size="lg" className="cc-patient-banner__avatar" />
      <div className="cc-patient-banner__info">
        <div className="cc-patient-banner__row">
          {/* CC-103: long names wrap rather than hide; the title repeats the full name. */}
          <Heading className="cc-patient-banner__name" title={name}>
            {name}
          </Heading>
          {status && (
            <Badge variant={status} dot>
              {statusLabel ?? statusText(status)}
            </Badge>
          )}
        </div>
        <dl className="cc-patient-banner__ids">
          {ids.map((item) => (
            <div key={item.label} className="cc-patient-banner__id">
              <dt>{item.label}</dt>
              <dd className={clsx(item.mono && 'cc-patient-banner__mono')}>{item.value}</dd>
            </div>
          ))}
        </dl>
        {details && <div className="cc-patient-banner__details">{details}</div>}
        {(allergies || alerts.length > 0) && (
          <div className="cc-patient-banner__flags">
            {allergies && (
              <div
                className={clsx('cc-patient-banner__allergies', `cc-patient-banner__allergies--${allergies.status}`)}
                role="note"
                aria-label="Allergies"
              >
                <span className="cc-patient-banner__allergies-label">Allergies</span>
                {allergies.status === 'recorded' ? (
                  <ul className="cc-patient-banner__allergies-list">
                    {allergies.entries.map((entry) => (
                      <li
                        key={entry.substance}
                        className={clsx(
                          'cc-patient-banner__allergy',
                          entry.severity === 'severe' && 'cc-patient-banner__allergy--severe',
                        )}
                      >
                        <AlertGlyph />
                        {allergyText(entry)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="cc-patient-banner__allergy cc-patient-banner__allergies-text">
                    {allergies.status === 'unrecorded' && <AlertGlyph />}
                    {allergies.status === 'nkda'
                      ? 'No known drug allergies'
                      : 'Not recorded. Review allergies before prescribing.'}
                  </span>
                )}
              </div>
            )}
            {alerts.length > 0 && (
              <ul className="cc-patient-banner__alerts" aria-label="Alerts">
                {alerts.map((a) => (
                  <li key={a} className="cc-patient-banner__alert">
                    {a}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      {actions && <div className="cc-patient-banner__actions">{actions}</div>}
    </div>
  );
}

const STATUS_TEXT: Record<string, string> = {
  'in-office': 'In office',
  prebooked: 'Prebooked',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function statusText(status: string) {
  return STATUS_TEXT[status] ?? status;
}

function AlertGlyph() {
  return (
    <svg
      className="cc-patient-banner__allergy-icon"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}
