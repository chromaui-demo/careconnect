import type { ReactNode } from 'react';
import type { Encounter, ErxOrder, ExtendedChart, LabOrder } from '@careconnect/api-client';
import type { SignRequirement } from '@careconnect/types';
import { Alert, Button } from '@careconnect/design-system';
import { severityLabel } from './AllergiesSection';
import { formatDateTime, statusLabel } from './format';
import { EXTENDED_SECTIONS, sectionDef, type SectionId } from './sections';
import { VitalsRecordedLine, VitalsSummary, hasVitals } from './VitalsSummary';

export interface UnsavedItem {
  id: string;
  label: string;
  section: string;
  status: string;
}

export interface EncounterReviewProps {
  encounter: Encounter;
  extended: ExtendedChart;
  labs: LabOrder[];
  erx: ErxOrder[];
  missing: SignRequirement[];
  unsaved: UnsavedItem[];
  /** Part of the chart failed to load, so the review would be incomplete. */
  loadProblem?: { message: string; onRetry: () => void } | null;
  locked: boolean;
  signing: boolean;
  signError: string | null;
  onEdit: (section: SectionId) => void;
  onSign: () => void;
  onBack: () => void;
}

function Block({
  title,
  section,
  locked,
  onEdit,
  children,
}: {
  title: string;
  section: SectionId;
  locked: boolean;
  onEdit: (section: SectionId) => void;
  children: ReactNode;
}) {
  return (
    <section className="cc-enc-review__block" aria-label={title}>
      <div className="cc-enc-review__block-head">
        <h3 className="cc-enc-subtitle">{title}</h3>
        {!locked && (
          <button type="button" className="cc-enc-link-button" onClick={() => onEdit(section)}>
            Edit<span className="cc-visually-hidden"> {title.toLowerCase()}</span>
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function Text({ value, required }: { value?: string | null; required?: boolean }) {
  if (value && value.trim()) return <p className="cc-enc-review__text">{value}</p>;
  return <p className={required ? 'cc-enc-review__missing' : 'cc-enc-muted'}>Not documented</p>;
}

/** The note as it will be signed, what still blocks signing, and the sign step. */
export function EncounterReview({
  encounter,
  extended,
  labs,
  erx,
  missing,
  unsaved,
  loadProblem,
  locked,
  signing,
  signError,
  onEdit,
  onSign,
  onBack,
}: EncounterReviewProps) {
  const blocked = missing.length > 0 || unsaved.length > 0 || !!loadProblem;
  const allergies = encounter.allergyEntries ?? [];
  const history = EXTENDED_SECTIONS.filter(
    (s) => !['ros', 'exam'].includes(s.key) && extended[s.key] && extended[s.key]!.trim(),
  );

  return (
    <div className="cc-enc-review">
      <div className="cc-enc-review__head">
        <h2 className="cc-enc-section-title" tabIndex={-1}>
          {locked ? 'Signed note' : 'Review note'}
        </h2>
        {locked ? (
          <p className="cc-enc-muted">
            Signed {formatDateTime(encounter.signedAt)}
            {encounter.signedByName ? ` by ${encounter.signedByName}` : ''}. Signed notes cannot be changed.
          </p>
        ) : (
          <p className="cc-enc-muted">Check the note below. Signing locks it and completes the visit.</p>
        )}
      </div>

      {!locked && blocked && (
        <Alert variant="warning" title="Complete these before signing">
          <ul className="cc-enc-review__todo">
            {loadProblem && (
              <li>
                {loadProblem.message}{' '}
                <button type="button" className="cc-enc-link-button" onClick={loadProblem.onRetry}>
                  Retry
                </button>
              </li>
            )}
            {unsaved.map((u) => (
              <li key={u.id}>
                {u.status === 'saving' ? `${u.label} is still saving.` : `${u.label} has changes that are not saved.`}{' '}
                <button type="button" className="cc-enc-link-button" onClick={() => onEdit(u.section as SectionId)}>
                  Go to {sectionDef(u.section as SectionId).label}
                </button>
              </li>
            ))}
            {missing.map((m) => (
              <li key={m.message}>
                {m.message}{' '}
                <button type="button" className="cc-enc-link-button" onClick={() => onEdit(m.section)}>
                  Go to {sectionDef(m.section).label}
                </button>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <Block title="Chief complaint" section="hpi" locked={locked} onEdit={onEdit}>
        <Text value={encounter.chiefComplaint} />
      </Block>
      <Block title="History of present illness" section="hpi" locked={locked} onEdit={onEdit}>
        <Text value={encounter.hpi} required={!encounter.chiefComplaint?.trim()} />
      </Block>
      <Block title="Review of systems" section="ros" locked={locked} onEdit={onEdit}>
        <Text value={extended.ros} />
      </Block>
      <Block title="Vital signs" section="vitals" locked={locked} onEdit={onEdit}>
        {hasVitals(encounter.vitals) ? (
          <>
            <VitalsSummary vitals={encounter.vitals!} compact />
            <VitalsRecordedLine vitals={encounter.vitals} />
          </>
        ) : (
          <p className="cc-enc-muted">No vitals recorded</p>
        )}
      </Block>
      <Block title="Physical exam" section="exam" locked={locked} onEdit={onEdit}>
        <Text value={extended.exam} />
      </Block>
      <Block title="Allergies" section="allergies" locked={locked} onEdit={onEdit}>
        {encounter.allergyStatus === 'nkda' ? (
          <p className="cc-enc-review__text">No known drug allergies</p>
        ) : allergies.length > 0 ? (
          <ul className="cc-enc-review__list">
            {allergies.map((a) => (
              <li key={a.substance}>
                <strong>{a.substance}</strong>
                {a.reaction ? `, ${a.reaction}` : ''} · {severityLabel(a.severity)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="cc-enc-review__missing">Not recorded</p>
        )}
      </Block>
      <Block title="Current medications" section="medications" locked={locked} onEdit={onEdit}>
        {encounter.medications && encounter.medications.length > 0 ? (
          <ul className="cc-enc-review__list">
            {encounter.medications.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        ) : (
          <p className="cc-enc-muted">None recorded</p>
        )}
      </Block>
      {history.map((h) => (
        <Block key={h.key} title={h.label} section={h.section} locked={locked} onEdit={onEdit}>
          <Text value={extended[h.key]} />
        </Block>
      ))}
      <Block title="Assessment" section="assessment" locked={locked} onEdit={onEdit}>
        <Text value={encounter.assessment} required />
      </Block>
      <Block title="Plan" section="assessment" locked={locked} onEdit={onEdit}>
        <Text value={encounter.plan} required />
      </Block>
      <Block title="Lab orders" section="labs" locked={locked} onEdit={onEdit}>
        {labs.length > 0 ? (
          <ul className="cc-enc-review__list">
            {labs.map((l) => (
              <li key={l.id}>
                {l.testName} · {statusLabel(l.status)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="cc-enc-muted">None ordered</p>
        )}
      </Block>
      <Block title="Prescriptions" section="erx" locked={locked} onEdit={onEdit}>
        {erx.length > 0 ? (
          <ul className="cc-enc-review__list">
            {erx.map((r) => (
              <li key={r.id}>
                <strong>{r.medication}</strong> {r.dosage} · {statusLabel(r.status)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="cc-enc-muted">None sent</p>
        )}
      </Block>

      {signError && (
        <Alert variant="error" title="The note was not signed">
          {signError}
        </Alert>
      )}

      <div className="cc-enc-review__footer">
        {!locked && <p className="cc-enc-muted">By signing you confirm this note is accurate and complete.</p>}
        <div className="cc-enc-actions">
          {!locked && (
            <Button variant="accent" onClick={onSign} loading={signing} disabled={blocked || signing}>
              Sign note
            </Button>
          )}
          <Button variant="secondary" onClick={onBack}>
            {locked ? 'View chart sections' : 'Back to chart'}
          </Button>
        </div>
      </div>
    </div>
  );
}
