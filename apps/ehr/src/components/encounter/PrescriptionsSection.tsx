import { useMemo, useState, type FormEvent } from 'react';
import { api, type Encounter, type ErxOrder } from '@careconnect/api-client';
import {
  MEDICATION_CATALOG,
  MEDICATION_FREQUENCIES,
  MEDICATION_ROUTES,
  findAllergyConflicts,
  formatPrescriptionSig,
  type PrescriptionInput,
} from '@careconnect/types';
import {
  Alert,
  Button,
  Checkbox,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@careconnect/design-system';
import { Combobox, type ComboboxOption } from './Combobox';
import { formatDateTime, statusLabel } from './format';
import { AlertIcon } from './icons';

export interface PrescriptionsSectionProps {
  encounter: Encounter;
  orders: ErxOrder[];
  locked: boolean;
  onSent: () => Promise<void>;
}

interface Draft {
  medication: string;
  dose: string;
  route: string;
  frequency: string;
  quantity: string;
  refills: string;
  pharmacy: string;
}

const EMPTY: Draft = {
  medication: '',
  dose: '',
  route: '',
  frequency: '',
  quantity: '',
  refills: '0',
  pharmacy: 'Riverbend Pharmacy',
};

type Errors = Partial<Record<keyof Draft, string>>;

function validate(d: Draft): Errors {
  const errors: Errors = {};
  if (!d.medication) errors.medication = 'Choose a medication from the list.';
  if (!d.dose.trim()) errors.dose = 'Enter a dose, e.g. 500 mg.';
  if (!d.route) errors.route = 'Choose a route.';
  if (!d.frequency) errors.frequency = 'Choose how often.';
  const qty = Number(d.quantity);
  if (!d.quantity.trim() || !Number.isInteger(qty) || qty < 1 || qty > 1000)
    errors.quantity = 'Enter a whole number from 1 to 1000.';
  const refills = Number(d.refills);
  if (d.refills.trim() === '' || !Number.isInteger(refills) || refills < 0 || refills > 11)
    errors.refills = 'Enter 0 to 11 refills.';
  return errors;
}

/** Structured prescribing with allergy checking and a review step before sending. */
export function PrescriptionsSection({ encounter, orders, locked, onSent }: PrescriptionsSectionProps) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState<'edit' | 'review'>('edit');
  const [override, setOverride] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const allergies = encounter.allergyEntries ?? [];
  const options: ComboboxOption[] = useMemo(
    () =>
      MEDICATION_CATALOG.map((m) => ({
        value: m.name,
        label: m.name,
        detail: `${m.strengths.join(', ')} ${m.form}`,
        keywords: m.classes,
      })),
    [],
  );
  const med = MEDICATION_CATALOG.find((m) => m.name === draft.medication);
  const conflicts = draft.medication ? findAllergyConflicts(draft.medication, allergies) : [];

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setConfirmation(null);
  };

  const chooseMedication = (name: string) => {
    const def = MEDICATION_CATALOG.find((m) => m.name === name);
    setDraft((d) => ({
      ...d,
      medication: name,
      dose: def ? def.strengths[0] : d.dose,
      route: def ? def.route : d.route,
    }));
    setErrors((e) => ({ ...e, medication: undefined, dose: undefined, route: undefined }));
    setOverride(false);
    setConfirmation(null);
  };

  const review = (e: FormEvent) => {
    e.preventDefault();
    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setError(null);
    setStep('review');
  };

  const rx: PrescriptionInput = {
    medication: draft.medication,
    dose: draft.dose.trim(),
    route: draft.route,
    frequency: draft.frequency,
    quantity: Number(draft.quantity),
    refills: Number(draft.refills),
    pharmacy: draft.pharmacy.trim() || undefined,
    allergyOverride: conflicts.length > 0 ? override : undefined,
  };

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      await api.createErxOrder(encounter.id, rx);
      setConfirmation(`${rx.medication} ${rx.dose} sent to ${rx.pharmacy ?? 'the pharmacy'}.`);
      setDraft(EMPTY);
      setOverride(false);
      setStep('edit');
      await onSent();
    } catch (err) {
      setError(`Prescription not sent: ${err instanceof Error ? err.message : 'request failed'}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="cc-stack">
      {!locked && step === 'edit' && (
        <form className="cc-enc-subsection" onSubmit={review} noValidate aria-labelledby="enc-rx-title">
          <h3 id="enc-rx-title" className="cc-enc-subtitle">
            New prescription
          </h3>
          <Combobox
            id="enc-rx-medication"
            label="Medication"
            options={options}
            value={draft.medication}
            onChange={chooseMedication}
            error={errors.medication}
            hint="Search by drug name or class."
          />
          {conflicts.length > 0 && (
            <Alert variant="error" title="Allergy warning">
              {conflicts.map((c) => c.reason).join(' ')}
            </Alert>
          )}
          <div className="cc-enc-rx-grid">
            <Input
              id="enc-rx-dose"
              label="Dose"
              value={draft.dose}
              error={errors.dose}
              hint={med ? `Available: ${med.strengths.join(', ')}` : undefined}
              onChange={(e) => set('dose', e.target.value)}
              autoComplete="off"
            />
            <Select
              id="enc-rx-route"
              label="Route"
              value={draft.route}
              error={errors.route}
              onChange={(e) => set('route', e.target.value)}
              options={[
                { value: '', label: 'Choose route' },
                ...MEDICATION_ROUTES.map((r) => ({ value: r, label: r })),
              ]}
            />
            <Select
              id="enc-rx-frequency"
              label="Frequency"
              value={draft.frequency}
              error={errors.frequency}
              onChange={(e) => set('frequency', e.target.value)}
              options={[
                { value: '', label: 'Choose frequency' },
                ...MEDICATION_FREQUENCIES.map((f) => ({ value: f, label: f })),
              ]}
            />
            <Input
              id="enc-rx-quantity"
              label="Quantity"
              inputMode="numeric"
              value={draft.quantity}
              error={errors.quantity}
              hint={med ? `Dispense as ${med.form}s` : undefined}
              onChange={(e) => set('quantity', e.target.value)}
              autoComplete="off"
            />
            <Input
              id="enc-rx-refills"
              label="Refills"
              inputMode="numeric"
              value={draft.refills}
              error={errors.refills}
              onChange={(e) => set('refills', e.target.value)}
              autoComplete="off"
            />
            <Input
              id="enc-rx-pharmacy"
              label="Pharmacy"
              value={draft.pharmacy}
              onChange={(e) => set('pharmacy', e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="cc-enc-actions">
            <Button type="submit">Review prescription</Button>
          </div>
        </form>
      )}

      {!locked && step === 'review' && (
        <section className="cc-enc-subsection" aria-labelledby="enc-rx-review-title">
          <h3 id="enc-rx-review-title" className="cc-enc-subtitle">
            Review prescription
          </h3>
          <dl className="cc-enc-dl">
            <div>
              <dt>Medication</dt>
              <dd>{rx.medication}</dd>
            </div>
            <div>
              <dt>Instructions</dt>
              <dd>{formatPrescriptionSig(rx)}</dd>
            </div>
            <div>
              <dt>Pharmacy</dt>
              <dd>{rx.pharmacy ?? 'Riverbend Pharmacy'}</dd>
            </div>
            <div>
              <dt>Patient allergies</dt>
              <dd>
                {encounter.allergyStatus === 'nkda'
                  ? 'No known drug allergies'
                  : allergies.length > 0
                    ? allergies.map((a) => a.substance).join(', ')
                    : 'Not recorded'}
              </dd>
            </div>
          </dl>
          {conflicts.length > 0 && (
            <div className="cc-enc-danger-box">
              <p className="cc-enc-danger-box__title">
                <AlertIcon size={16} />
                Allergy conflict
              </p>
              <p>{conflicts.map((c) => c.reason).join(' ')}</p>
              <Checkbox
                id="enc-rx-override"
                label="I reviewed this allergy and the benefit outweighs the risk"
                description="The override is recorded in the audit log."
                checked={override}
                onChange={(e) => setOverride(e.target.checked)}
              />
            </div>
          )}
          {encounter.allergyStatus === 'unrecorded' && (
            <Alert variant="warning">
              Allergies are not recorded for this patient. Confirm allergies before sending.
            </Alert>
          )}
          {error && <Alert variant="error">{error}</Alert>}
          <div className="cc-enc-actions">
            <Button
              variant={conflicts.length > 0 ? 'danger' : 'primary'}
              onClick={() => void send()}
              loading={sending}
              disabled={sending || (conflicts.length > 0 && !override)}
            >
              Send prescription
            </Button>
            <Button variant="secondary" onClick={() => setStep('edit')} disabled={sending}>
              Edit
            </Button>
          </div>
        </section>
      )}

      {confirmation && (
        <p role="status" className="cc-enc-success-text">
          {confirmation}
        </p>
      )}

      {orders.length > 0 ? (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>Medication</TableHeader>
              <TableHeader>Instructions</TableHeader>
              <TableHeader>Pharmacy</TableHeader>
              <TableHeader>Status</TableHeader>
              <TableHeader>Sent</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{r.medication}</TableCell>
                <TableCell>{r.dosage}</TableCell>
                <TableCell>{r.pharmacy ?? 'Not recorded'}</TableCell>
                <TableCell>{statusLabel(r.status)}</TableCell>
                <TableCell>{formatDateTime(r.orderedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className="cc-enc-muted">No prescriptions sent for this visit.</p>
      )}
    </div>
  );
}
