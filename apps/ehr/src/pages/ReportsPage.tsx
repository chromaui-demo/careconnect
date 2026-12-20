import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { api, type MonthlyBillingSummary, type ReportsOverview } from '@careconnect/api-client';
import {
  Button,
  Select,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { useHasRole } from '../components/RequireRole';
import {
  LoadState,
  Section,
  StatusBadge,
  formatCurrency,
  formatCurrencyWhole,
  formatDate,
  formatDateTime,
  formatMonth,
  formatPercent,
  sentenceCase,
  useLoad,
} from '../components/backoffice';
import { BackofficeBarChart, BackofficeLineChart, chartColors } from '../components/charts/BackofficeCharts';
import { BILLING_VIEW_ROLES } from './billing/permissions';

type Row = Record<string, unknown>;

interface Column {
  key: string;
  header: string;
  /** How to show the value: money, a date, a date and time, a status badge, a percent, or plain text. */
  kind?: 'currency' | 'date' | 'datetime' | 'status' | 'percent' | 'number' | 'text';
}

interface ReportDef {
  id: string;
  label: string;
  description: string;
  columns: Column[];
  load: () => Promise<Row[]>;
  billingOnly?: boolean;
}

const REPORTS: ReportDef[] = [
  {
    id: 'incomplete',
    label: 'Unsigned encounters',
    description: 'Encounters still in progress, waiting for the provider to sign.',
    columns: [
      { key: 'patientName', header: 'Patient' },
      { key: 'status', header: 'Status', kind: 'status' },
      { key: 'chiefComplaint', header: 'Chief complaint' },
    ],
    load: async () => (await api.getIncompleteEncounters()) as unknown as Row[],
  },
  {
    id: 'complete',
    label: 'Signed encounters',
    description: 'The 50 most recently signed encounters.',
    columns: [
      { key: 'patientName', header: 'Patient' },
      { key: 'patientMrn', header: 'MRN' },
      { key: 'visitDate', header: 'Visit', kind: 'date' },
      { key: 'signedAt', header: 'Signed', kind: 'datetime' },
      { key: 'chiefComplaint', header: 'Chief complaint' },
    ],
    load: async () => (await api.getCompleteEncountersReport()) as unknown as Row[],
  },
  {
    id: 'recent',
    label: 'New patients',
    description: 'The 20 most recently registered patients.',
    columns: [
      { key: 'name', header: 'Patient' },
      { key: 'createdAt', header: 'Registered', kind: 'datetime' },
    ],
    load: async () => (await api.getRecentPatientsReport()) as unknown as Row[],
  },
  {
    id: 'visits',
    label: 'Visits by status',
    description: 'All appointments by status. A no-show is a past appointment that was never checked in or cancelled.',
    columns: [
      { key: 'status', header: 'Status', kind: 'status' },
      { key: 'count', header: 'Appointments', kind: 'number' },
      { key: 'share', header: 'Share', kind: 'percent' },
    ],
    load: async () => {
      const rows = await api.backoffice.getVisitsByStatus();
      const total = rows.reduce((s, r) => s + r.count, 0);
      return rows.map((r) => ({ ...r, share: total ? r.count / total : 0 }));
    },
  },
  {
    id: 'payments',
    label: 'Payments received',
    description: 'Insurance payments posted from ERAs and payments from patients, newest first.',
    billingOnly: true,
    columns: [
      { key: 'date', header: 'Received', kind: 'date' },
      { key: 'from', header: 'From' },
      { key: 'patientName', header: 'Patient' },
      { key: 'claimNumber', header: 'Claim' },
      { key: 'reference', header: 'Reference' },
      { key: 'amount', header: 'Amount', kind: 'currency' },
    ],
    load: async () => (await api.backoffice.getPaymentsReceived()) as unknown as Row[],
  },
  {
    id: 'invoiceable',
    label: 'Patients with a balance',
    description: 'Patients who owe a balance on billed claims, and when they were last sent a statement.',
    billingOnly: true,
    columns: [
      { key: 'name', header: 'Patient' },
      { key: 'mrn', header: 'MRN' },
      { key: 'amount', header: 'Balance due', kind: 'currency' },
      { key: 'lastStatementAt', header: 'Last statement', kind: 'date' },
    ],
    load: async () => (await api.getInvoiceablePatientsReport()) as unknown as Row[],
  },
  {
    id: 'statements',
    label: 'Statements sent',
    description: 'Patient statements logged from the patient AR worklist.',
    billingOnly: true,
    columns: [
      { key: 'sentAt', header: 'Sent', kind: 'datetime' },
      { key: 'patientName', header: 'Patient' },
      { key: 'amount', header: 'Amount', kind: 'currency' },
      { key: 'sentBy', header: 'Logged by' },
    ],
    load: async () => (await api.backoffice.getMailedStatements()) as unknown as Row[],
  },
  {
    id: 'kpis',
    label: 'Practice counts',
    description: 'Current counts across the practice.',
    columns: [
      { key: 'metric', header: 'Measure' },
      { key: 'value', header: 'Count', kind: 'number' },
    ],
    load: async () => {
      const k = await api.getPracticeKpisReport();
      const labels: Record<string, string> = {
        totalPatients: 'Patients',
        signedEncounters: 'Signed encounters',
        unsignedEncounters: 'Unsigned encounters',
        draftClaims: 'Draft claims',
        claimsAwaitingPayer: 'Claims awaiting the payer',
        deniedOrRejectedClaims: 'Denied or rejected claims',
        unmatchedEraLines: 'ERA lines to post',
      };
      return Object.entries(k).map(([key, value]) => ({ metric: labels[key] ?? sentenceCase(key), value }));
    },
  },
  {
    id: 'ad-hoc-claims',
    label: 'Claims export',
    description: 'Every claim with its number, date of service, payer, status, charges and balance.',
    billingOnly: true,
    columns: [
      { key: 'claimNumber', header: 'Claim' },
      { key: 'patientName', header: 'Patient' },
      { key: 'dateOfService', header: 'Date of service', kind: 'date' },
      { key: 'payerName', header: 'Payer' },
      { key: 'status', header: 'Status', kind: 'status' },
      { key: 'totalAmount', header: 'Charges', kind: 'currency' },
      { key: 'balance', header: 'Balance', kind: 'currency' },
    ],
    load: async () => (await api.runAdHocReport('claims')) as Row[],
  },
  {
    id: 'ad-hoc-patients',
    label: 'Patients export',
    description: 'Every patient with MRN, date of birth and contact details.',
    columns: [
      { key: 'name', header: 'Patient' },
      { key: 'mrn', header: 'MRN' },
      { key: 'dateOfBirth', header: 'Date of birth', kind: 'date' },
      { key: 'phone', header: 'Phone' },
      { key: 'email', header: 'Email' },
    ],
    load: async () => (await api.runAdHocReport('patients')) as Row[],
  },
];

function formatValue(value: unknown, kind: Column['kind']): ReactNode {
  if (value === null || value === undefined || value === '') return <span className="bo-muted">—</span>;
  switch (kind) {
    case 'currency':
      return formatCurrency(Number(value));
    case 'date':
      return formatDate(String(value));
    case 'datetime':
      return formatDateTime(String(value));
    case 'status':
      return <StatusBadge status={String(value)} />;
    case 'percent':
      return formatPercent(Number(value));
    case 'number':
      return Number(value).toLocaleString('en-US');
    default:
      return String(value);
  }
}

function plainValue(value: unknown, kind: Column['kind']): string {
  if (value === null || value === undefined) return '';
  if (kind === 'currency') return Number(value).toFixed(2);
  if (kind === 'status') return sentenceCase(String(value));
  if (kind === 'percent') return formatPercent(Number(value));
  return String(value);
}

function downloadCsv(report: ReportDef, rows: Row[]) {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const lines = [
    report.columns.map((c) => esc(c.header)).join(','),
    ...rows.map((r) => report.columns.map((c) => esc(plainValue(r[c.key], c.kind))).join(',')),
  ];
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${report.id}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function ReportTable({ report }: { report: ReportDef }) {
  const load = useLoad(useCallback(() => report.load(), [report]));
  const rows = load.data ?? [];
  return (
    <Section
      id="report"
      title={report.label}
      meta={`${report.description}${load.data ? ` ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}.` : ''}`}
      actions={
        rows.length > 0 ? (
          <Button size="sm" variant="secondary" onClick={() => downloadCsv(report, rows)}>
            Download CSV
          </Button>
        ) : undefined
      }
    >
      <LoadState
        what={report.label.toLowerCase()}
        loading={load.loading}
        error={load.error}
        onRetry={load.reload}
        hasData={!!load.data}
        empty={rows.length === 0}
        emptyTitle="Nothing to report"
      >
        <Table label={report.label}>
          <TableHead>
            <TableRow>
              {report.columns.map((c) => (
                <TableHeader
                  key={c.key}
                  className={
                    c.kind === 'currency' || c.kind === 'number' || c.kind === 'percent' ? 'bo-num' : undefined
                  }
                >
                  {c.header}
                </TableHeader>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={String(row.id ?? row.claimNumber ?? i)}>
                {report.columns.map((c) => (
                  <TableCell
                    key={c.key}
                    className={
                      c.kind === 'currency' || c.kind === 'number' || c.kind === 'percent' ? 'bo-num' : undefined
                    }
                  >
                    {formatValue(row[c.key], c.kind)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </LoadState>
    </Section>
  );
}

function BloodPressureReport() {
  const [patientId, setPatientId] = useState('');
  const patientsLoad = useLoad(useCallback(() => api.getPatients(), []));
  const vitalsLoad = useLoad(
    useCallback(() => (patientId ? api.backoffice.getVitalsHistory(patientId) : Promise.resolve([])), [patientId]),
  );
  const patient = patientsLoad.data?.find((p) => p.id === patientId);
  const points = vitalsLoad.data ?? [];
  return (
    <Section
      id="report"
      title="Blood pressure by visit"
      meta="Systolic and diastolic pressure recorded in each encounter's vitals, for one patient."
    >
      <div className="bo-toolbar">
        <LoadState
          what="patients"
          loading={patientsLoad.loading}
          error={patientsLoad.error}
          onRetry={patientsLoad.reload}
        >
          <Select
            label="Patient"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            options={[
              { value: '', label: 'Choose a patient' },
              ...(patientsLoad.data ?? []).map((p) => ({
                value: p.id,
                label: `${p.firstName} ${p.lastName} · DOB ${formatDate(p.dateOfBirth)}`,
              })),
            ]}
          />
        </LoadState>
      </div>
      {patientId && (
        <LoadState
          what="vitals"
          loading={vitalsLoad.loading}
          error={vitalsLoad.error}
          onRetry={vitalsLoad.reload}
          hasData={!!vitalsLoad.data}
          empty={points.length === 0}
          emptyTitle="No blood pressure recorded"
          emptyDescription="None of this patient's encounters have vitals with a blood pressure."
        >
          <BackofficeLineChart
            title={`Blood pressure by visit · ${patient ? `${patient.firstName} ${patient.lastName}` : ''}`}
            subtitle={`${points.length} ${points.length === 1 ? 'visit' : 'visits'} with vitals · mmHg`}
            data={points}
            xKey="visitDate"
            xLabel="Visit"
            formatX={formatDate}
            series={[
              { key: 'systolic', label: 'Systolic', color: chartColors.primary },
              { key: 'diastolic', label: 'Diastolic', color: chartColors.info },
            ]}
            yDomain={[40, 'auto']}
          />
          <Table label="Blood pressure by visit">
            <TableHead>
              <TableRow>
                <TableHeader>Visit</TableHeader>
                <TableHeader className="bo-num">Systolic (mmHg)</TableHeader>
                <TableHeader className="bo-num">Diastolic (mmHg)</TableHeader>
                <TableHeader className="bo-num">Heart rate (bpm)</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {points.map((p) => (
                <TableRow key={p.encounterId}>
                  <TableCell>{formatDate(p.visitDate)}</TableCell>
                  <TableCell className="bo-num">{p.systolic}</TableCell>
                  <TableCell className="bo-num">{p.diastolic}</TableCell>
                  <TableCell className="bo-num">{p.heartRate ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </LoadState>
      )}
    </Section>
  );
}

function Overview({ overview }: { overview: ReportsOverview }) {
  const ns = overview.noShow;
  return (
    <div className="bo-tiles">
      <StatCard
        label="Appointments today"
        value={overview.today.scheduled}
        delta={`${overview.today.cancelled} cancelled`}
      />
      <StatCard
        label="Checked in now"
        value={overview.today.checkedIn}
        delta={`${overview.today.completed} completed today`}
      />
      <StatCard
        label={`No-show rate, last ${ns.windowDays} days`}
        value={formatPercent(ns.rate)}
        delta={`${ns.noShows} of ${ns.noShows + ns.kept} past appointments`}
      />
      <StatCard label="Open tasks" value={overview.openTasks} />
    </div>
  );
}

export function ReportsPage() {
  const canSeeBilling = useHasRole(BILLING_VIEW_ROLES);
  const [reportId, setReportId] = useState<string | null>(null);
  const overviewLoad = useLoad(useCallback(() => api.backoffice.getReportsOverview(), []));
  const monthlyLoad = useLoad(
    useCallback(
      () =>
        canSeeBilling ? api.backoffice.getMonthlyBillingSummary() : Promise.resolve([] as MonthlyBillingSummary[]),
      [canSeeBilling],
    ),
  );
  const reports = useMemo(() => REPORTS.filter((r) => canSeeBilling || !r.billingOnly), [canSeeBilling]);
  const report = reports.find((r) => r.id === reportId);
  const weeks = overviewLoad.data?.weeks ?? [];

  return (
    <PageContainer title="Reports">
      <div className="bo-page">
        <Section id="today" title="Today" meta={formatDate(new Date().toISOString())}>
          <LoadState
            what="today's numbers"
            loading={overviewLoad.loading}
            error={overviewLoad.error}
            onRetry={overviewLoad.reload}
          >
            {overviewLoad.data && <Overview overview={overviewLoad.data} />}
          </LoadState>
        </Section>

        <Section id="run" title="Run a report">
          <ul className="bo-views" aria-label="Reports">
            {reports.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="bo-view"
                  aria-pressed={reportId === r.id}
                  onClick={() => setReportId(r.id)}
                >
                  {r.label}
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="bo-view"
                aria-pressed={reportId === 'bp'}
                onClick={() => setReportId('bp')}
              >
                Blood pressure by visit
              </button>
            </li>
          </ul>
        </Section>

        {reportId === 'bp' ? <BloodPressureReport /> : report ? <ReportTable key={report.id} report={report} /> : null}

        <div className="bo-chart-grid">
          {overviewLoad.data && (
            <BackofficeBarChart
              title="Appointments per week, last 12 weeks"
              subtitle="By scheduled date. No-show: a past appointment never checked in or cancelled."
              data={weeks}
              xKey="weekStart"
              xLabel="Week starting"
              formatX={(d) => formatDate(d).replace(/, \d{4}$/, '')}
              series={[
                { key: 'completed', label: 'Seen', color: chartColors.primary },
                { key: 'noShow', label: 'No-show', color: chartColors.accent },
                { key: 'cancelled', label: 'Cancelled', color: chartColors.muted },
                { key: 'upcoming', label: 'Upcoming', color: chartColors.info },
              ]}
              stacked
            />
          )}
          {canSeeBilling && (
            <LoadState
              what="billing totals"
              loading={monthlyLoad.loading}
              error={monthlyLoad.error}
              onRetry={monthlyLoad.reload}
            >
              {(monthlyLoad.data ?? []).length > 0 && (
                <BackofficeBarChart<MonthlyBillingSummary>
                  title="Billed charges and payments received, by month"
                  subtitle="Same figures as the Claims page: charges by date of service, payments by date received."
                  data={monthlyLoad.data ?? []}
                  xKey="month"
                  xLabel="Month"
                  formatX={formatMonth}
                  formatY={formatCurrencyWhole}
                  series={[
                    { key: 'charges', label: 'Billed charges', color: chartColors.info },
                    { key: 'insurancePayments', label: 'Insurance payments', color: chartColors.primary },
                    { key: 'patientPayments', label: 'Patient payments', color: chartColors.accent },
                  ]}
                />
              )}
            </LoadState>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
