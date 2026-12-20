import { useMemo, useState, type FormEvent } from 'react';
import { api, type LabOrder } from '@careconnect/api-client';
import { LAB_TEST_CATALOG } from '@careconnect/types';
import {
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@careconnect/design-system';
import { Combobox, type ComboboxOption } from './Combobox';
import { formatDateTime, statusLabel } from './format';

export interface LabOrdersSectionProps {
  encounterId: string;
  orders: LabOrder[];
  locked: boolean;
  onOrdered: () => Promise<void>;
}

/** Orderable test search, confirmation, and this visit's lab orders. */
export function LabOrdersSection({ encounterId, orders, locked, onOrdered }: LabOrdersSectionProps) {
  const [test, setTest] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [lastOrderedId, setLastOrderedId] = useState<string | null>(null);

  const options: ComboboxOption[] = useMemo(
    () =>
      LAB_TEST_CATALOG.map((t) => ({
        value: t.name,
        label: t.name,
        detail: `${t.code} · ${t.specimen}`,
        keywords: [t.code, ...t.aliases],
      })),
    [],
  );

  const [duplicate, setDuplicate] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void place(false);
  };

  const place = async (force: boolean) => {
    setConfirmation(null);
    if (!test) {
      setFieldError('Choose a test from the list.');
      return;
    }
    if (!force && orders.some((o) => o.testName === test && o.status !== 'resulted')) {
      setDuplicate(test);
      return;
    }
    setDuplicate(null);
    setFieldError(null);
    setError(null);
    setSubmitting(true);
    try {
      const order = await api.createLabOrder(encounterId, test);
      setLastOrderedId(order.id);
      setConfirmation(`${test} ordered.`);
      setTest('');
      await onOrdered();
    } catch (err) {
      setError(`${test} was not ordered: ${err instanceof Error ? err.message : 'request failed'}.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cc-stack">
      {!locked && (
        <form className="cc-enc-form-row cc-enc-form-row--order" onSubmit={submit} noValidate>
          <Combobox
            id="enc-lab-test"
            label="Test"
            options={options}
            value={test}
            onChange={(v) => {
              setTest(v);
              if (v) setFieldError(null);
            }}
            error={fieldError ?? undefined}
            hint="Search by name, code or common abbreviation, e.g. CBC or A1c."
          />
          <Button type="submit" loading={submitting} disabled={submitting}>
            Order test
          </Button>
        </form>
      )}
      {duplicate && duplicate === test && (
        <Alert
          variant="warning"
          title={`${duplicate} is already ordered for this visit`}
          action={
            <>
              <Button size="sm" variant="secondary" onClick={() => void place(true)} disabled={submitting}>
                Order again
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDuplicate(null)}>
                Cancel
              </Button>
            </>
          }
        >
          It has no result yet. Order it again only if a second specimen is needed.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {confirmation && (
        <p role="status" className="cc-enc-success-text">
          {confirmation}
        </p>
      )}
      {orders.length > 0 ? (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>Test</TableHeader>
              <TableHeader>Status</TableHeader>
              <TableHeader>Ordered</TableHeader>
              <TableHeader>Results</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((l) => (
              <TableRow key={l.id} className={l.id === lastOrderedId ? 'cc-enc-row--new' : undefined}>
                <TableCell>{l.testName}</TableCell>
                <TableCell>{statusLabel(l.status)}</TableCell>
                <TableCell>{formatDateTime(l.orderedAt)}</TableCell>
                <TableCell>
                  {l.results.length > 0
                    ? l.results.map((r) => `${r.value} ${r.unit}${r.abnormal ? ' (abnormal)' : ''}`).join(', ')
                    : 'Pending'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className="cc-enc-muted">No labs ordered for this visit.</p>
      )}
    </div>
  );
}
