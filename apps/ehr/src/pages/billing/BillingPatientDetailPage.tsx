import { useCallback, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '@careconnect/api-client';
import {
  Alert,
  Breadcrumb,
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../../shell/Page';
import { useHasRole } from '../../components/RequireRole';
import {
  LoadState,
  Section,
  StatusBadge,
  errorMessage,
  formatCurrency,
  formatDate,
  sentenceCase,
  useLoad,
} from '../../components/backoffice';
import { PaymentDialog } from '../../components/backoffice/PaymentDialog';
import { BILLING_WRITE_ROLES } from './permissions';
import { usePageTitle } from '../../shell/usePageTitle';

export function BillingPatientDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { push } = useToast();
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const [payer, setPayer] = useState('');
  const [memberId, setMemberId] = useState('');
  const [group, setGroup] = useState('');
  const [coverageError, setCoverageError] = useState('');
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState(false);
  const load = useLoad(useCallback(() => api.billing.getPatient(id), [id]));
  const patient = load.data;
  usePageTitle(patient && `${patient.firstName} ${patient.lastName} · Billing`);

  const addCoverage = async (e: FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    if (!payer.trim() || !memberId.trim()) {
      setCoverageError('Enter both the payer and the member ID.');
      return;
    }
    setSaving(true);
    setCoverageError('');
    try {
      await api.billing.addCoverage(patient.id, {
        payerName: payer.trim(),
        memberId: memberId.trim(),
        groupNumber: group.trim() || undefined,
      });
      push(`${payer.trim()} coverage added.`, 'success');
      setPayer('');
      setMemberId('');
      setGroup('');
      load.reload();
    } catch (err) {
      setCoverageError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!patient) {
    return (
      <PageContainer title="Billing patient">
        <LoadState what="patient" loading={load.loading} error={load.error} onRetry={load.reload}>
          {null}
        </LoadState>
      </PageContainer>
    );
  }

  const name = `${patient.firstName} ${patient.lastName}`;
  const billed = patient.claims.filter((c) => c.status !== 'draft' && c.status !== 'ready');

  return (
    <PageContainer
      title={name}
      actions={
        canWrite && patient.balance > 0 ? (
          <Button variant="primary" onClick={() => setPaying(true)}>
            Record payment
          </Button>
        ) : undefined
      }
    >
      <div className="bo-page">
        <Breadcrumb items={[{ label: 'Billing patients', href: '/billing/patients' }, { label: name }]} />
        <dl className="bo-facts" aria-label="Account summary">
          <div>
            <dt>MRN</dt>
            <dd>{patient.mrn ?? '—'}</dd>
          </div>
          <div>
            <dt>Date of birth</dt>
            <dd>{formatDate(patient.dateOfBirth)}</dd>
          </div>
          <div>
            <dt>Balance due</dt>
            <dd>{formatCurrency(patient.balance)}</dd>
          </div>
          <div>
            <dt>Billed claims</dt>
            <dd>{billed.length}</dd>
          </div>
        </dl>

        <Section
          id="claims"
          title="Claims"
          meta="Newest first. Balance is charges less insurance and patient payments."
        >
          {patient.claims.length === 0 ? (
            <p className="bo-muted">No claims for this patient.</p>
          ) : (
            <Table label="Claims">
              <TableHead>
                <TableRow>
                  <TableHeader>Claim</TableHeader>
                  <TableHeader>Date of service</TableHeader>
                  <TableHeader>Payer</TableHeader>
                  <TableHeader>Status</TableHeader>
                  <TableHeader className="bo-num">Charges</TableHeader>
                  <TableHeader className="bo-num">Balance</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {patient.claims.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link className="bo-link" to={`/billing/claims/${c.id}`}>
                        {c.claimNumber ?? 'Open claim'}
                      </Link>
                    </TableCell>
                    <TableCell className="bo-nowrap">{formatDate(c.dateOfService)}</TableCell>
                    <TableCell>{c.payerName ?? '—'}</TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>
                    <TableCell className="bo-num">{formatCurrency(c.totalAmount)}</TableCell>
                    <TableCell className="bo-num">
                      {c.status === 'draft' || c.status === 'ready' ? (
                        <span className="bo-muted">Not billed</span>
                      ) : (
                        formatCurrency(c.balance)
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>

        <Section id="payments" title="Patient payments">
          {(patient.payments ?? []).length === 0 ? (
            <p className="bo-muted">No patient payments recorded.</p>
          ) : (
            <Table label="Patient payments">
              <TableHead>
                <TableRow>
                  <TableHeader>Date</TableHeader>
                  <TableHeader>Method</TableHeader>
                  <TableHeader>Reference</TableHeader>
                  <TableHeader className="bo-num">Amount</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {(patient.payments ?? []).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="bo-nowrap">{formatDate(p.paidAt)}</TableCell>
                    <TableCell>{sentenceCase(p.method)}</TableCell>
                    <TableCell>{p.note ?? <span className="bo-muted">—</span>}</TableCell>
                    <TableCell className="bo-num">{formatCurrency(p.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>

        <Section id="coverage" title="Insurance coverage">
          {patient.coverages.length === 0 ? (
            <p className="bo-muted">No active coverage. Claims to a payer need the member ID on file.</p>
          ) : (
            <Table label="Insurance coverage">
              <TableHead>
                <TableRow>
                  <TableHeader>Rank</TableHeader>
                  <TableHeader>Payer</TableHeader>
                  <TableHeader>Member ID</TableHeader>
                  <TableHeader>Group</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {patient.coverages.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.rank === 1 ? 'Primary' : c.rank === 2 ? 'Secondary' : `#${c.rank}`}</TableCell>
                    <TableCell>{c.payerName}</TableCell>
                    <TableCell>{c.memberId ?? '—'}</TableCell>
                    <TableCell>{c.groupNumber ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {canWrite && (
            <form className="bo-panel bo-form" onSubmit={addCoverage} noValidate aria-label="Add coverage">
              {coverageError && (
                <Alert variant="error" className="bo-form__full">
                  {coverageError}
                </Alert>
              )}
              <Input label="Payer" value={payer} onChange={(e) => setPayer(e.target.value)} required fullWidth />
              <Input
                label="Member ID"
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                required
                fullWidth
              />
              <Input
                label="Group number (optional)"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                fullWidth
              />
              <div className="bo-form__full">
                <Button type="submit" variant="secondary" loading={saving}>
                  Add coverage
                </Button>
              </div>
            </form>
          )}
        </Section>
      </div>
      {paying && (
        <PaymentDialog
          row={{ patientId: patient.id, name, balance: patient.balance, mrn: patient.mrn }}
          onClose={() => setPaying(false)}
          onRecorded={load.reload}
        />
      )}
    </PageContainer>
  );
}
