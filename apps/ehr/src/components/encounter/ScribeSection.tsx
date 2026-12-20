import { useState } from 'react';
import { api, type ScribeSession } from '@careconnect/api-client';
import { Alert, Button, Textarea } from '@careconnect/design-system';

export interface ScribeSectionProps {
  encounterId: string;
  locked: boolean;
  /** Reloads the encounter after a draft is applied. */
  onApplied: () => Promise<void>;
}

/** Drafts HPI, assessment and plan from a visit transcript for the clinician to edit. */
export function ScribeSection({ encounterId, locked, onApplied }: ScribeSectionProps) {
  const [transcript, setTranscript] = useState(
    'Patient reports sore throat and fever for 3 days. No difficulty breathing.',
  );
  const [scribe, setScribe] = useState<ScribeSession | null>(null);
  const [busy, setBusy] = useState<'generate' | 'apply' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  const generate = async () => {
    setBusy('generate');
    setError(null);
    setApplied(false);
    try {
      const session = await api.startScribe(encounterId);
      setScribe(await api.submitScribeTranscript(session.id, transcript));
    } catch (e) {
      setError(`The draft was not generated: ${e instanceof Error ? e.message : 'request failed'}.`);
    } finally {
      setBusy(null);
    }
  };

  const apply = async () => {
    if (!scribe) return;
    setBusy('apply');
    setError(null);
    try {
      await api.applyScribe(scribe.id);
      await onApplied();
      setApplied(true);
    } catch (e) {
      setError(`The draft was not applied: ${e instanceof Error ? e.message : 'request failed'}.`);
    } finally {
      setBusy(null);
    }
  };

  if (locked) return <p className="cc-enc-muted">The scribe is unavailable because this note is signed.</p>;

  return (
    <div className="cc-stack">
      <p className="cc-enc-muted">
        Paste or capture the visit conversation. The scribe drafts HPI, assessment and plan; review every line before
        signing.
      </p>
      <Textarea
        id="enc-scribe-transcript"
        label="Transcript"
        rows={5}
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        fullWidth
      />
      <div className="cc-enc-actions">
        <Button
          variant="secondary"
          onClick={() => void generate()}
          loading={busy === 'generate'}
          disabled={!!busy || !transcript.trim()}
        >
          Generate draft
        </Button>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {scribe && (
        <section className="cc-enc-subsection" aria-labelledby="enc-scribe-draft-title">
          <h3 id="enc-scribe-draft-title" className="cc-enc-subtitle">
            Draft
          </h3>
          <dl className="cc-enc-dl cc-enc-dl--stacked">
            <div>
              <dt>HPI</dt>
              <dd>{scribe.generatedHpi}</dd>
            </div>
            <div>
              <dt>Assessment</dt>
              <dd>{scribe.generatedAssessment}</dd>
            </div>
            <div>
              <dt>Plan</dt>
              <dd>{scribe.generatedPlan}</dd>
            </div>
          </dl>
          <p className="cc-enc-muted">Applying replaces the current HPI, assessment and plan.</p>
          <div className="cc-enc-actions">
            <Button onClick={() => void apply()} loading={busy === 'apply'} disabled={!!busy}>
              Apply to chart
            </Button>
            {applied && (
              <span role="status" className="cc-enc-success-text">
                Draft applied to HPI, assessment and plan.
              </span>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
