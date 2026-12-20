import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Era, type EraDetail } from '@careconnect/api-client';
import {
  Alert,
  Breadcrumb,
  Button,
  FileUpload,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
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
  useLoad,
} from '../../components/backoffice';
import { BILLING_WRITE_ROLES } from './permissions';
import { usePageTitle } from '../../shell/usePageTitle';

/** Quick client-side read of pasted X12 so staff see what will import before they send it. */
function previewX12(text: string): { ok: boolean; message: string } {
  const t = text.trim();
  if (!t) return { ok: false, message: 'Paste the 835 content or choose a file.' };
  if (!t.startsWith('ISA')) return { ok: false, message: 'X12 files start with an ISA segment.' };
  if (!/ST\*835/.test(t)) return { ok: false, message: 'No ST*835 segment: this is not a remittance file.' };
  const clp = (t.match(/(^|~)\s*CLP\*/g) ?? []).length;
  if (clp === 0) return { ok: false, message: 'No CLP claim payment lines found.' };
  const payer = /N1\*PR\*([^*~]+)/.exec(t)?.[1];
  const check = /TRN\*\d\*([^*~]+)/.exec(t)?.[1];
  return {
    ok: true,
    message: `${clp} claim ${clp === 1 ? 'line' : 'lines'}${payer ? ` from ${payer}` : ''}${check ? `, check ${check}` : ''}.`,
  };
}

function postedStatus(e: Era): { status: string; label: string } {
  const lines = e.lineCount ?? 0;
  const posted = e.postedCount ?? 0;
  if (lines > 0 && posted === lines) return { status: 'posted', label: 'Posted' };
  if (posted > 0) return { status: 'unmatched', label: `${posted} of ${lines} posted` };
  return { status: 'draft', label: 'Not posted' };
}

function ImportEraDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { push } = useToast();
  const [x12, setX12] = useState('');
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const preview = previewX12(x12);

  const importEra = async () => {
    setImporting(true);
    setError('');
    try {
      const res = await api.backoffice.importEra(x12);
      push(
        `Imported ${res.payerName} check ${res.checkNumber ?? ''}: ${res.lines} lines, ${res.matched} matched to claims.`,
        'success',
      );
      onClose();
      navigate(`/billing/eras/${res.id}`);
    } catch (err) {
      setError(errorMessage(err, 'The ERA was not imported.'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open
      title="Import an ERA"
      description="An 835 remittance from a payer or clearinghouse."
      onClose={onClose}
      size="lg"
      confirmLabel="Import ERA"
      onConfirm={importEra}
      confirmDisabled={!preview.ok}
      confirmLoading={importing}
      dirty={x12 !== ''}
    >
      <div className="bo-stack">
        {error && (
          <Alert variant="error" title="Not imported">
            {error}
          </Alert>
        )}
        <FileUpload
          label="835 file"
          accept=".txt,.edi,.x12,.835"
          hint={fileName ? `Loaded ${fileName}` : 'Or paste the content below'}
          onFilesSelected={(files) => {
            const file = files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              setX12(String(reader.result ?? ''));
              setFileName(file.name);
            };
            reader.readAsText(file);
          }}
        />
        <Textarea
          label="835 content"
          value={x12}
          onChange={(e) => {
            setX12(e.target.value);
            setFileName('');
          }}
          rows={10}
          fullWidth
          spellCheck={false}
          className="bo-mono"
          placeholder="ISA*00*          *00*          *ZZ*PAYER..."
          hint={x12 ? preview.message : undefined}
          error={x12 && !preview.ok ? preview.message : undefined}
        />
      </div>
    </Modal>
  );
}

export function EraPage() {
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const [importOpen, setImportOpen] = useState(false);
  const erasLoad = useLoad(useCallback(() => api.getEras(), []));
  const eras = erasLoad.data ?? [];
  const unposted = eras.filter((e) => (e.postedCount ?? 0) < (e.lineCount ?? 0)).length;

  return (
    <PageContainer
      title="ERAs"
      actions={
        canWrite ? (
          <Button variant="primary" onClick={() => setImportOpen(true)}>
            Import ERA
          </Button>
        ) : undefined
      }
    >
      <div className="bo-page">
        <Section
          id="eras"
          title="Remittances"
          meta={erasLoad.data ? `${eras.length} ERAs · ${unposted} with lines still to post` : undefined}
        >
          <LoadState
            what="ERAs"
            loading={erasLoad.loading}
            error={erasLoad.error}
            onRetry={erasLoad.reload}
            hasData={!!erasLoad.data}
            empty={eras.length === 0}
            emptyTitle="No ERAs yet"
            emptyDescription="Import an 835 remittance to post payer payments."
          >
            <Table label="Remittances">
              <TableHead>
                <TableRow>
                  <TableHeader>Check</TableHeader>
                  <TableHeader>Received</TableHeader>
                  <TableHeader>Payer</TableHeader>
                  <TableHeader className="bo-num">Check amount</TableHeader>
                  <TableHeader className="bo-num">Paid on lines</TableHeader>
                  <TableHeader>Posting</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {eras.map((e) => {
                  const posted = postedStatus(e);
                  return (
                    <TableRow key={e.id}>
                      <TableCell>
                        <Link className="bo-link" to={`/billing/eras/${e.id}`}>
                          {e.checkNumber ?? 'No check number'}
                        </Link>
                      </TableCell>
                      <TableCell className="bo-nowrap">{formatDate(e.receivedAt)}</TableCell>
                      <TableCell>{e.payerName}</TableCell>
                      <TableCell className="bo-num">{formatCurrency(e.totalAmount)}</TableCell>
                      <TableCell className="bo-num">{formatCurrency(e.paidTotal)}</TableCell>
                      <TableCell>
                        <StatusBadge status={posted.status} label={posted.label} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </LoadState>
        </Section>
      </div>
      {importOpen && <ImportEraDialog onClose={() => setImportOpen(false)} />}
    </PageContainer>
  );
}

type EraLine = EraDetail['payments'][number];

function MatchControl({ line, onMatch }: { line: EraLine; onMatch: (claimId: string) => Promise<void> }) {
  const [claimId, setClaimId] = useState('');
  const [busy, setBusy] = useState(false);
  const candidates = line.candidates ?? [];
  if (candidates.length === 0) {
    return <span className="bo-small bo-muted">No billed claim for {line.patientName}</span>;
  }
  return (
    <div className="bo-toolbar">
      <Select
        label={`Claim for ${line.patientName}`}
        value={claimId}
        onChange={(e) => setClaimId(e.target.value)}
        options={[
          { value: '', label: 'Choose a claim' },
          ...candidates.map((c) => ({
            value: c.id,
            label: `${c.claimNumber} · ${formatDate(c.dateOfService)} · ${c.payerName ?? 'No payer'} · ${formatCurrency(c.totalAmount)}`,
          })),
        ]}
      />
      <Button
        size="sm"
        disabled={!claimId}
        loading={busy}
        onClick={async () => {
          setBusy(true);
          await onMatch(claimId);
          setBusy(false);
        }}
      >
        Post to claim
      </Button>
    </div>
  );
}

export function EraDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { push } = useToast();
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const eraLoad = useLoad(useCallback(() => api.getEra(id), [id]));
  const era = eraLoad.data;
  usePageTitle(era && `ERA ${era.checkNumber ?? ''} · ${era.payerName}`);
  const counts = useMemo(() => {
    const lines = era?.payments ?? [];
    return { total: lines.length, unmatched: lines.filter((l) => l.status === 'unmatched').length };
  }, [era]);

  const match = async (line: EraLine, claimId: string) => {
    try {
      await api.billing.matchEraPayment(id, line.id, claimId);
      push(`Posted ${formatCurrency(line.paidAmount)} for ${line.patientName}.`, 'success');
      eraLoad.reload();
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  const unmatch = async (line: EraLine) => {
    try {
      await api.billing.unmatchEraPayment(id, line.id);
      push(`Unposted the ${line.patientName} line.`, 'success');
      eraLoad.reload();
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  if (!era) {
    return (
      <PageContainer title="ERA">
        <LoadState what="ERA" loading={eraLoad.loading} error={eraLoad.error} onRetry={eraLoad.reload}>
          {null}
        </LoadState>
      </PageContainer>
    );
  }

  return (
    <PageContainer title={`ERA · ${era.payerName} · ${era.checkNumber ?? 'no check number'}`}>
      <div className="bo-page">
        <Breadcrumb items={[{ label: 'ERAs', href: '/billing/eras' }, { label: era.checkNumber ?? 'ERA' }]} />
        <dl className="bo-facts" aria-label="Remittance details">
          <div>
            <dt>Received</dt>
            <dd>{formatDate(era.receivedAt)}</dd>
          </div>
          <div>
            <dt>Payer</dt>
            <dd>{era.payerName}</dd>
          </div>
          <div>
            <dt>Check amount</dt>
            <dd>{formatCurrency(era.totalAmount)}</dd>
          </div>
          <div>
            <dt>Lines to post</dt>
            <dd>
              {counts.unmatched} of {counts.total}
            </dd>
          </div>
        </dl>
        <Section
          title="Claim payment lines"
          meta="Post each line to the claim it pays. Denied lines carry the payer's reason."
        >
          <Table label="Claim payment lines">
            <TableHead>
              <TableRow>
                <TableHeader>Patient</TableHeader>
                <TableHeader>Claim</TableHeader>
                <TableHeader className="bo-num">Paid</TableHeader>
                <TableHeader>Adjustment</TableHeader>
                <TableHeader>Status</TableHeader>
                <TableHeader visuallyHidden>Actions</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {era.payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.patientName ?? '—'}</TableCell>
                  <TableCell>
                    {p.claimId ? (
                      <Link className="bo-link" to={`/billing/eras/${id}/claims/${p.claimId}`}>
                        {p.claimNumber ?? 'View remit'}
                      </Link>
                    ) : canWrite ? (
                      <MatchControl line={p} onMatch={(claimId) => match(p, claimId)} />
                    ) : (
                      <span className="bo-muted">Not posted</span>
                    )}
                  </TableCell>
                  <TableCell className="bo-num">{formatCurrency(p.paidAmount)}</TableCell>
                  <TableCell>
                    {p.adjustmentCode ? (
                      <span className="bo-cell-stack">
                        <span>{p.adjustmentCode}</span>
                        {p.adjustmentReason && <span>{p.adjustmentReason}</span>}
                      </span>
                    ) : (
                      <span className="bo-muted">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.status === 'matched' ? 'posted' : p.status} />
                  </TableCell>
                  <TableCell>
                    {canWrite && p.status === 'matched' && (
                      <div className="bo-row-actions">
                        <Button size="sm" variant="ghost" onClick={() => unmatch(p)}>
                          Unpost<span className="cc-visually-hidden"> {p.patientName}</span>
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
      </div>
    </PageContainer>
  );
}

export function EraClaimDetailPage() {
  const { eraId = '', claimId = '' } = useParams<{ eraId: string; claimId: string }>();
  const load = useLoad(useCallback(() => api.billing.getEraClaimDetail(eraId, claimId), [eraId, claimId]));
  const d = load.data;
  usePageTitle(d && `Remit for ${d.claimNumber ?? 'claim'} · ${d.patientName ?? ''}`);

  return (
    <PageContainer title={d ? `Remit for ${d.claimNumber ?? 'claim'} · ${d.patientName ?? ''}` : 'Remit for claim'}>
      <div className="bo-page">
        <Breadcrumb
          items={[
            { label: 'ERAs', href: '/billing/eras' },
            { label: d?.checkNumber ?? 'ERA', href: `/billing/eras/${eraId}` },
            { label: d?.claimNumber ?? 'Claim' },
          ]}
        />
        <LoadState what="remit" loading={load.loading} error={load.error} onRetry={load.reload} hasData={!!d}>
          {d && (
            <>
              <dl className="bo-facts" aria-label="Remit details">
                <div>
                  <dt>Claim</dt>
                  <dd>
                    <Link className="bo-link" to={`/billing/claims/${d.claimId}`}>
                      {d.claimNumber}
                    </Link>
                  </dd>
                </div>
                <div>
                  <dt>Date of service</dt>
                  <dd>{formatDate(d.dateOfService)}</dd>
                </div>
                <div>
                  <dt>Payer · check</dt>
                  <dd>
                    {d.payerName} · {d.checkNumber ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt>Charged</dt>
                  <dd>{formatCurrency(d.chargedAmount)}</dd>
                </div>
                <div>
                  <dt>Paid</dt>
                  <dd>{formatCurrency(d.paidAmount)}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    <StatusBadge status={d.status === 'matched' ? 'posted' : d.status} />
                  </dd>
                </div>
              </dl>
              <Section title="Adjustments" meta="Charged minus paid, with the payer's adjustment reason code.">
                {d.adjustments.length === 0 ? (
                  <p className="bo-muted">No adjustments: the claim was paid in full.</p>
                ) : (
                  <Table label="Adjustments">
                    <TableHead>
                      <TableRow>
                        <TableHeader>Code</TableHeader>
                        <TableHeader>Reason</TableHeader>
                        <TableHeader className="bo-num">Amount</TableHeader>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.adjustments.map((a) => (
                        <TableRow key={a.code}>
                          <TableCell>{a.code}</TableCell>
                          <TableCell>{a.description}</TableCell>
                          <TableCell className="bo-num">{formatCurrency(a.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Section>
            </>
          )}
        </LoadState>
      </div>
    </PageContainer>
  );
}
