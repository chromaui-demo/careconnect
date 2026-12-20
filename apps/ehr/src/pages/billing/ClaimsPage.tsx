import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, type Claim, type MonthlyBillingSummary } from '@careconnect/api-client';
import {
  Button,
  DataGrid,
  type DataGridColumn,
  DateRangePicker,
  Input,
  Modal,
  Pagination,
  Select,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../../shell/Page';
import { useHasRole } from '../../components/RequireRole';
import {
  CheckIcon,
  LoadState,
  Section,
  StatusBadge,
  errorMessage,
  formatCurrency,
  formatCurrencyWhole,
  formatDate,
  formatMonth,
  useLoad,
} from '../../components/backoffice';
import { BackofficeBarChart, chartColors } from '../../components/charts/BackofficeCharts';
import { BILLING_WRITE_ROLES } from './permissions';

const PAGE_SIZE = 10;

type ViewId = 'all' | 'ready' | 'rejected' | 'denied' | 'aged';

const VIEWS: Array<{ id: ViewId; label: string; test: (c: Claim) => boolean }> = [
  { id: 'all', label: 'All claims', test: () => true },
  {
    id: 'ready',
    label: 'Ready to submit',
    test: (c) => (c.status === 'draft' || c.status === 'ready') && c.scrubIssues === 0,
  },
  { id: 'rejected', label: 'Rejected', test: (c) => c.status === 'rejected' },
  { id: 'denied', label: 'Denied', test: (c) => c.status === 'denied' },
  {
    id: 'aged',
    label: 'Older than 30 days',
    test: (c) => c.status !== 'draft' && (c.balance ?? 0) > 0 && (c.ageDays ?? 0) > 30,
  },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'ready', label: 'Ready' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'denied', label: 'Denied' },
  { value: 'paid', label: 'Paid' },
];

const SORTS = [
  { value: 'dos-desc', label: 'Date of service, newest first' },
  { value: 'dos-asc', label: 'Date of service, oldest first' },
  { value: 'balance-desc', label: 'Balance, highest first' },
  { value: 'amount-desc', label: 'Charges, highest first' },
];

type RuleResult = {
  claimId: string;
  claimNumber?: string | null;
  passed?: boolean;
  applied: string[];
  failures?: string[];
};

export function ClaimsPage() {
  const navigate = useNavigate();
  const { push } = useToast();
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const [params, setParams] = useSearchParams();
  const view = (VIEWS.find((v) => v.id === params.get('view'))?.id ?? 'all') as ViewId;
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [dos, setDos] = useState({ from: '', to: '' });
  const [sort, setSort] = useState('dos-desc');
  const [page, setPage] = useState(1);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [rulesRunning, setRulesRunning] = useState(false);
  const [ruleResults, setRuleResults] = useState<RuleResult[] | null>(null);
  const [rulesError, setRulesError] = useState('');

  const claimsLoad = useLoad(useCallback(() => api.getClaims(), []));
  const monthlyLoad = useLoad(useCallback(() => api.backoffice.getMonthlyBillingSummary(), []));
  const claims = useMemo(() => claimsLoad.data ?? [], [claimsLoad.data]);

  const setView = (id: ViewId) => {
    const next = new URLSearchParams(params);
    if (id === 'all') next.delete('view');
    else next.set('view', id);
    setParams(next, { replace: true });
    setPage(1);
  };

  // Filter and search the whole list first, then sort, then paginate, so every count agrees.
  const filtered = useMemo(() => {
    const viewTest = VIEWS.find((v) => v.id === view)!.test;
    const q = query.trim().toLowerCase();
    const rows = claims.filter((c) => {
      if (!viewTest(c)) return false;
      if (status !== 'all' && c.status !== status) return false;
      const day = (c.dateOfService ?? '').slice(0, 10);
      if (dos.from && day < dos.from) return false;
      if (dos.to && day > dos.to) return false;
      if (q) {
        const hay = `${c.patientName} ${c.claimNumber ?? ''} ${c.payerName ?? ''} ${c.patientMrn ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const by: Record<string, (a: Claim, b: Claim) => number> = {
      'dos-desc': (a, b) => (b.dateOfService ?? '').localeCompare(a.dateOfService ?? ''),
      'dos-asc': (a, b) => (a.dateOfService ?? '').localeCompare(b.dateOfService ?? ''),
      'balance-desc': (a, b) => (b.balance ?? 0) - (a.balance ?? 0),
      'amount-desc': (a, b) => Number(b.totalAmount) - Number(a.totalAmount),
    };
    return [...rows].sort(by[sort]);
  }, [claims, view, status, dos, query, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const filteredCharges = filtered.reduce((s, c) => s + Number(c.totalAmount), 0);
  const filtersActive = status !== 'all' || query !== '' || dos.from !== '' || dos.to !== '';
  const draftsInView = filtered.filter((c) => c.status === 'draft' || c.status === 'ready');

  const payerChart = useMemo(() => {
    const totals = new Map<string, number>();
    for (const c of filtered) {
      if (c.status === 'draft' || c.status === 'ready') continue;
      const payer = c.payerName || 'No payer on claim';
      totals.set(payer, (totals.get(payer) ?? 0) + Number(c.totalAmount));
    }
    return [...totals.entries()]
      .map(([payer, charges]) => ({ payer, charges: Math.round(charges * 100) / 100 }))
      .sort((a, b) => b.charges - a.charges);
  }, [filtered]);

  const columns: DataGridColumn<Claim>[] = [
    {
      id: 'claim',
      header: 'Claim',
      accessor: (c) => <span className="bo-nowrap bo-mono">{c.claimNumber ?? 'Unnumbered'}</span>,
    },
    {
      id: 'patient',
      header: 'Patient',
      accessor: (c) => (
        <span className="bo-cell-stack">
          <span>{c.patientName}</span>
          {c.patientMrn && <span>MRN {c.patientMrn}</span>}
        </span>
      ),
    },
    {
      id: 'dos',
      header: 'Date of service',
      accessor: (c) => <span className="bo-nowrap">{formatDate(c.dateOfService)}</span>,
    },
    { id: 'payer', header: 'Payer', accessor: (c) => c.payerName ?? <span className="bo-muted">None</span> },
    {
      id: 'status',
      header: 'Status',
      accessor: (c) => (
        <span className="bo-cell-stack">
          <StatusBadge status={c.status} />
          {(c.status === 'draft' || c.status === 'ready') && (c.scrubIssues ?? 0) > 0 && (
            <span>
              {c.scrubIssues} {c.scrubIssues === 1 ? 'check fails' : 'checks fail'}
            </span>
          )}
        </span>
      ),
    },
    {
      id: 'reason',
      header: 'Denial or rejection reason',
      accessor: (c) =>
        c.denialReason ? <span className="bo-small">{c.denialReason}</span> : <span className="bo-muted">—</span>,
    },
    {
      id: 'age',
      header: 'Age',
      numeric: true,
      accessor: (c) => (
        <span className="bo-num">{c.ageDays === null || c.ageDays === undefined ? '—' : `${c.ageDays} d`}</span>
      ),
    },
    {
      id: 'amount',
      header: 'Charges',
      numeric: true,
      accessor: (c) => <span className="bo-num">{formatCurrency(c.totalAmount)}</span>,
    },
    {
      id: 'balance',
      header: 'Balance',
      numeric: true,
      accessor: (c) =>
        c.status === 'draft' || c.status === 'ready' ? (
          <span className="bo-muted">Not billed</span>
        ) : (
          <span className="bo-num">{formatCurrency(c.balance)}</span>
        ),
    },
  ];

  const runRules = async () => {
    setRulesRunning(true);
    setRulesError('');
    try {
      const { results } = await api.billing.runRules(
        'claim-submission',
        draftsInView.map((c) => c.id),
      );
      setRuleResults(results);
      const passed = results.filter((r) => r.passed !== false).length;
      push(
        `Rules ran on ${results.length} claims: ${passed} passed, ${results.length - passed} need fixes.`,
        'success',
      );
      claimsLoad.reload();
      monthlyLoad.reload();
    } catch (err) {
      setRulesError(errorMessage(err, 'Could not run the rules. Try again.'));
    } finally {
      setRulesRunning(false);
    }
  };

  const closeRules = () => {
    setRulesOpen(false);
    setRuleResults(null);
    setRulesError('');
  };

  const claimLabel = (id: string) => claims.find((c) => c.id === id);

  return (
    <PageContainer
      title="Claims"
      actions={
        canWrite ? (
          <Button variant="primary" onClick={() => navigate('/billing/claims/new')}>
            Create claim
          </Button>
        ) : undefined
      }
    >
      <div className="bo-page">
        <Section
          id="claims-worklist"
          title="Claims worklist"
          meta={
            claimsLoad.data
              ? `${filtered.length} ${filtered.length === 1 ? 'claim' : 'claims'} · ${formatCurrency(filteredCharges)} in charges`
              : undefined
          }
          actions={
            canWrite ? (
              <Button size="sm" variant="secondary" onClick={() => setRulesOpen(true)} disabled={!claimsLoad.data}>
                Run submission rules
              </Button>
            ) : undefined
          }
        >
          <ul className="bo-views" aria-label="Saved views">
            {VIEWS.map((v) => (
              <li key={v.id}>
                <button type="button" className="bo-view" aria-pressed={view === v.id} onClick={() => setView(v.id)}>
                  {v.label}
                  <span className="bo-view__count">{claims.filter(v.test).length}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="bo-toolbar" role="search" aria-label="Filter claims">
            <div className="bo-toolbar__grow">
              <Input
                label="Search"
                type="search"
                placeholder="Patient, MRN, claim number or payer"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                fullWidth
              />
            </div>
            <Select
              label="Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              options={STATUS_OPTIONS}
            />
            <DateRangePicker
              label="Date of service"
              value={dos}
              onChange={(v) => {
                setDos(v);
                setPage(1);
              }}
            />
            <Select label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} options={SORTS} />
            {filtersActive && (
              <Button
                variant="ghost"
                onClick={() => {
                  setStatus('all');
                  setQuery('');
                  setDos({ from: '', to: '' });
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            )}
          </div>

          <LoadState
            what="claims"
            loading={claimsLoad.loading}
            error={claimsLoad.error}
            onRetry={claimsLoad.reload}
            hasData={Boolean(claimsLoad.data)}
            empty={filtered.length === 0}
            emptyTitle={claims.length === 0 ? 'No claims yet' : 'No claims match'}
            emptyDescription={
              claims.length === 0
                ? 'Claims appear here once a visit is billed.'
                : 'Change the view or clear the filters to see more claims.'
            }
            emptyAction={
              claims.length === 0 && canWrite ? (
                <Button onClick={() => navigate('/billing/claims/new')}>Create claim</Button>
              ) : undefined
            }
          >
            <DataGrid
              label="Claims"
              columns={columns}
              rows={pageRows}
              rowKey={(c) => c.id}
              getRowHref={(c) => `/billing/claims/${c.id}`}
              primaryColumn="claim"
              renderRowLink={({ href, className, children }) => (
                <Link to={href} className={`${className} bo-link`} onClick={(e) => e.stopPropagation()}>
                  {children}
                </Link>
              )}
            />
            <div className="bo-toolbar">
              <p className="bo-section__meta" aria-live="polite">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of{' '}
                {filtered.length}
              </p>
              {totalPages > 1 && (
                <div className="bo-toolbar__actions">
                  <Pagination page={currentPage} totalPages={totalPages} onPageChange={setPage} />
                </div>
              )}
            </div>
          </LoadState>
        </Section>

        <div className="bo-chart-grid">
          <LoadState
            what="billing totals"
            loading={monthlyLoad.loading}
            error={monthlyLoad.error}
            onRetry={monthlyLoad.reload}
            empty={(monthlyLoad.data ?? []).length === 0}
            emptyTitle="No billed charges or payments yet"
          >
            <BackofficeBarChart<MonthlyBillingSummary>
              title="Billed charges and payments received, by month"
              subtitle="Charges on submitted, rejected, denied and paid claims by date of service; payments from posted ERAs and patients by date received. All claims, not filtered."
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
          </LoadState>
          {claimsLoad.data &&
            (payerChart.length > 0 ? (
              <BackofficeBarChart
                title="Billed charges by payer"
                subtitle={`Claims in the current view, excluding drafts not yet submitted · ${formatCurrency(
                  payerChart.reduce((s, p) => s + p.charges, 0),
                )}`}
                data={payerChart}
                xKey="payer"
                xLabel="Payer"
                formatY={formatCurrencyWhole}
                series={[{ key: 'charges', label: 'Billed charges', color: chartColors.info }]}
              />
            ) : (
              <div className="bo-panel">
                <h2 className="bo-section__title">Billed charges by payer</h2>
                <p className="bo-muted">No submitted claims in the current view.</p>
              </div>
            ))}
        </div>
      </div>

      <Modal
        open={rulesOpen}
        title={ruleResults ? 'Submission rules results' : 'Run submission rules?'}
        onClose={closeRules}
        size="md"
        confirmLabel={
          ruleResults ? undefined : `Run on ${draftsInView.length} ${draftsInView.length === 1 ? 'draft' : 'drafts'}`
        }
        onConfirm={ruleResults || draftsInView.length === 0 ? undefined : runRules}
        confirmLoading={rulesRunning}
        cancelLabel={ruleResults ? 'Close' : 'Cancel'}
      >
        {rulesError && <p className="bo-compare__mismatch">{rulesError}</p>}
        {!ruleResults ? (
          draftsInView.length === 0 ? (
            <p>There are no draft claims in the current view. Change the view or filters to include drafts.</p>
          ) : (
            <>
              <p>
                The claim-submission rules check each draft with the pre-submission scrubber. Drafts that pass are
                submitted to the clearinghouse; drafts that fail stay as drafts with the reason listed.
              </p>
              <p className="bo-muted">
                {draftsInView.length} {draftsInView.length === 1 ? 'draft' : 'drafts'} in the current view:{' '}
                {draftsInView
                  .slice(0, 6)
                  .map((c) => c.claimNumber)
                  .join(', ')}
                {draftsInView.length > 6 ? ` and ${draftsInView.length - 6} more` : ''}.
              </p>
            </>
          )
        ) : (
          <ul className="bo-checklist" aria-label="Results by claim">
            {ruleResults.map((r) => {
              const c = claimLabel(r.claimId);
              const passed = r.passed !== false;
              return (
                <li key={r.claimId}>
                  <CheckIcon passed={passed} />
                  <span>
                    <strong>
                      {r.claimNumber ?? c?.claimNumber} · {c?.patientName}
                    </strong>{' '}
                    {passed ? 'passed' : 'failed'}
                    <span className="bo-checklist__detail">
                      {passed ? r.applied.join('; ') || 'No rule changed this claim.' : (r.failures ?? []).join('; ')}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </PageContainer>
  );
}
