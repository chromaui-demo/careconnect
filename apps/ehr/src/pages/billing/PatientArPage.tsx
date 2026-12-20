import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type PatientAr } from '@careconnect/api-client';
import {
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
  errorMessage,
  formatCurrency,
  formatCurrencyWhole,
  formatDate,
  useLoad,
} from '../../components/backoffice';
import { PaymentDialog } from '../../components/backoffice/PaymentDialog';
import { BackofficeBarChart, chartColors } from '../../components/charts/BackofficeCharts';
import { BILLING_WRITE_ROLES } from './permissions';

const BUCKETS = [
  { key: 'current', label: '0–30 days' },
  { key: 'days31to60', label: '31–60 days' },
  { key: 'days61to90', label: '61–90 days' },
  { key: 'over90', label: 'Over 90 days' },
] as const;

export function PatientArPage() {
  const { push } = useToast();
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const [query, setQuery] = useState('');
  const [paying, setPaying] = useState<PatientAr | null>(null);
  const arLoad = useLoad(useCallback(() => api.getPatientAr(), []));
  const rows = useMemo(() => arLoad.data ?? [], [arLoad.data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => `${r.name} ${r.mrn ?? ''}`.toLowerCase().includes(q)) : rows;
  }, [rows, query]);

  const totals = useMemo(() => {
    const t = { current: 0, days31to60: 0, days61to90: 0, over90: 0, balance: 0 };
    for (const r of filtered) {
      t.balance += r.balance;
      for (const b of BUCKETS) t[b.key] += r.aging?.[b.key] ?? 0;
    }
    return t;
  }, [filtered]);

  const sendStatement = async (row: PatientAr) => {
    try {
      const res = await api.backoffice.sendStatement(row.patientId);
      push(`Statement for ${formatCurrency(res.amount)} logged for ${row.name}.`, 'success');
      arLoad.reload();
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  return (
    <PageContainer title="Patient accounts receivable">
      <div className="bo-page">
        <Section
          id="ar-worklist"
          title="Patient balances"
          meta={
            arLoad.data
              ? `${filtered.length} ${filtered.length === 1 ? 'patient' : 'patients'} · ${formatCurrency(totals.balance)} open · aged from date of service`
              : undefined
          }
        >
          <div className="bo-toolbar" role="search" aria-label="Filter balances">
            <div className="bo-toolbar__grow">
              <Input
                label="Search"
                type="search"
                placeholder="Patient name or MRN"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                fullWidth
              />
            </div>
          </div>
          <LoadState
            what="patient balances"
            loading={arLoad.loading}
            error={arLoad.error}
            onRetry={arLoad.reload}
            hasData={!!arLoad.data}
            empty={filtered.length === 0}
            emptyTitle={rows.length === 0 ? 'No open patient balances' : 'No patients match'}
            emptyDescription={rows.length === 0 ? 'Every billed claim is paid.' : 'Try another name or MRN.'}
          >
            <Table label="Patient balances by age">
              <TableHead>
                <TableRow>
                  <TableHeader>Patient</TableHeader>
                  {BUCKETS.map((b) => (
                    <TableHeader key={b.key} className="bo-num">
                      {b.label}
                    </TableHeader>
                  ))}
                  <TableHeader className="bo-num">Balance</TableHeader>
                  <TableHeader>Last payment</TableHeader>
                  <TableHeader>Last statement</TableHeader>
                  <TableHeader visuallyHidden>Actions</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.patientId}>
                    <TableCell>
                      <span className="bo-cell-stack">
                        <Link className="bo-link" to={`/billing/patients/${r.patientId}`}>
                          {r.name}
                        </Link>
                        <span>
                          MRN {r.mrn ?? '—'} · DOB {formatDate(r.dateOfBirth)}
                        </span>
                      </span>
                    </TableCell>
                    {BUCKETS.map((b) => (
                      <TableCell key={b.key} className="bo-num">
                        {r.aging?.[b.key] ? formatCurrency(r.aging[b.key]) : <span className="bo-muted">—</span>}
                      </TableCell>
                    ))}
                    <TableCell className="bo-num">
                      <strong>{formatCurrency(r.balance)}</strong>
                    </TableCell>
                    <TableCell className="bo-nowrap">{formatDate(r.lastPaymentAt)}</TableCell>
                    <TableCell className="bo-nowrap">
                      {r.lastStatementAt ? formatDate(r.lastStatementAt) : <span className="bo-muted">Never</span>}
                    </TableCell>
                    <TableCell>
                      {canWrite && (
                        <div className="bo-row-actions">
                          <Button size="sm" variant="secondary" onClick={() => setPaying(r)}>
                            Record payment<span className="cc-visually-hidden"> from {r.name}</span>
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => sendStatement(r)}>
                            Log statement<span className="cc-visually-hidden"> for {r.name}</span>
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableHeader scope="row">Total</TableHeader>
                  {BUCKETS.map((b) => (
                    <TableCell key={b.key} className="bo-num">
                      <strong>{formatCurrency(totals[b.key])}</strong>
                    </TableCell>
                  ))}
                  <TableCell className="bo-num">
                    <strong>{formatCurrency(totals.balance)}</strong>
                  </TableCell>
                  <TableCell colSpan={3} />
                </TableRow>
              </TableBody>
            </Table>
          </LoadState>
        </Section>

        {arLoad.data && totals.balance > 0 && (
          <BackofficeBarChart
            title="Open patient balances by age"
            subtitle={`Patients in the list above · ${formatCurrency(totals.balance)} total, aged from date of service`}
            data={BUCKETS.map((b) => ({ bucket: b.label, balance: Math.round(totals[b.key] * 100) / 100 }))}
            xKey="bucket"
            xLabel="Age"
            formatY={formatCurrencyWhole}
            series={[{ key: 'balance', label: 'Open balance', color: chartColors.accent }]}
            height={220}
          />
        )}
      </div>
      {paying && <PaymentDialog row={paying} onClose={() => setPaying(null)} onRecorded={arLoad.reload} />}
    </PageContainer>
  );
}
