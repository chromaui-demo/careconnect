import { useCallback, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type ClaimScrubResult } from '@careconnect/api-client';
import {
  Alert,
  Breadcrumb,
  Button,
  Input,
  Modal,
  TabPanel,
  Tabs,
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
  CheckIcon,
  LoadState,
  Section,
  StatusBadge,
  errorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  useLoad,
} from '../../components/backoffice';
import { BILLING_WRITE_ROLES } from './permissions';
import { usePageTitle } from '../../shell/usePageTitle';

const ICD10 = /^[A-TV-Z][0-9][0-9A-Z](\.[0-9A-Z]{1,4})?$/;
const SUBMITTABLE = ['draft', 'ready', 'rejected'];

function Checklist({ scrub }: { scrub: ClaimScrubResult }) {
  return (
    <ul className="bo-checklist" aria-label="Pre-submission checks">
      {scrub.checks.map((c) => (
        <li key={c.id}>
          <CheckIcon passed={c.passed} />
          <span>
            {c.label}
            <span className="cc-visually-hidden">{c.passed ? ': passed' : ': failed'}</span>
            {c.detail && <span className="bo-checklist__detail">{c.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ClaimDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { push } = useToast();
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const [tab, setTab] = useState('lines');
  const [x12, setX12] = useState('');
  const [x12Error, setX12Error] = useState('');
  const [exporting, setExporting] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [icd, setIcd] = useState('');
  const [icdDesc, setIcdDesc] = useState('');
  const [icdError, setIcdError] = useState('');
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [saving, setSaving] = useState(false);

  const claimLoad = useLoad(useCallback(() => api.getClaim(id), [id]));
  const dxLoad = useLoad(useCallback(() => api.billing.getDiagnoses(id), [id]));
  const notesLoad = useLoad(useCallback(() => api.billing.getClaimNotes(id), [id]));
  const scrubLoad = useLoad(useCallback(() => api.backoffice.getClaimScrub(id), [id]));
  const claim = claimLoad.data;
  usePageTitle(claim && `Claim ${claim.claimNumber ?? ''} · ${claim.patientName}`);

  const refresh = () => {
    claimLoad.reload();
    scrubLoad.reload();
  };

  const exportX12 = async () => {
    setExporting(true);
    setX12Error('');
    setTab('x12');
    try {
      setX12(await api.billing.exportX12(id));
    } catch (err) {
      setX12Error(errorMessage(err, 'Could not build the X12 file.'));
    } finally {
      setExporting(false);
    }
  };

  const copyX12 = async () => {
    try {
      await navigator.clipboard.writeText(x12);
      push('X12 copied to the clipboard.', 'success');
    } catch {
      push('Copy failed. Select the text and copy it instead.', 'error');
    }
  };

  const downloadX12 = () => {
    const url = URL.createObjectURL(new Blob([x12], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${claim?.claimNumber ?? 'claim'}-837p.x12`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const submit = async () => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = (await api.submitClaim(id)) as { status: string; message?: string };
      push(res.message ?? 'Claim submitted.', 'success');
      setSubmitOpen(false);
      refresh();
    } catch (err) {
      setSubmitError(errorMessage(err, 'The clearinghouse did not accept the claim.'));
      scrubLoad.reload();
    } finally {
      setSubmitting(false);
    }
  };

  const addDiagnosis = async (e: FormEvent) => {
    e.preventDefault();
    const code = icd.trim().toUpperCase();
    if (!ICD10.test(code)) {
      setIcdError('Enter an ICD-10 code: a letter, two characters and an optional decimal part, e.g. E11.9.');
      return;
    }
    setSaving(true);
    setIcdError('');
    try {
      await api.billing.addDiagnosis(id, code, icdDesc.trim() || undefined);
      setIcd('');
      setIcdDesc('');
      dxLoad.reload();
      scrubLoad.reload();
      claimLoad.reload();
    } catch (err) {
      setIcdError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeDiagnosis = async (dxId: string) => {
    try {
      await api.backoffice.deleteDiagnosis(id, dxId);
      dxLoad.reload();
      scrubLoad.reload();
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  const addNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setNoteError('Write the note before adding it.');
      return;
    }
    setSaving(true);
    setNoteError('');
    try {
      await api.billing.addClaimNote(id, note.trim());
      setNote('');
      notesLoad.reload();
    } catch (err) {
      setNoteError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!claim) {
    return (
      <PageContainer title="Claim">
        <LoadState what="claim" loading={claimLoad.loading} error={claimLoad.error} onRetry={claimLoad.reload}>
          {null}
        </LoadState>
      </PageContainer>
    );
  }

  const canSubmit = canWrite && SUBMITTABLE.includes(claim.status);
  const scrub = scrubLoad.data;
  const dx = dxLoad.data ?? [];
  const notes = notesLoad.data ?? [];

  return (
    <PageContainer
      title={`${claim.claimNumber ?? 'Claim'} · ${claim.patientName}`}
      actions={
        <>
          <Button variant="secondary" onClick={exportX12} loading={exporting}>
            Export X12
          </Button>
          {canSubmit && (
            <Button
              variant="primary"
              onClick={() => {
                setSubmitError('');
                scrubLoad.reload();
                setSubmitOpen(true);
              }}
            >
              {claim.status === 'rejected' ? 'Resubmit claim' : 'Submit claim'}
            </Button>
          )}
        </>
      }
    >
      <div className="bo-page">
        <Breadcrumb items={[{ label: 'Claims', href: '/billing/claims' }, { label: claim.claimNumber ?? 'Claim' }]} />

        <div className="bo-stack">
          <div className="bo-toolbar">
            <StatusBadge status={claim.status} />
            {claim.tags?.map((t) => (
              <span key={t} className="bo-small bo-muted">
                Tag: {t}
              </span>
            ))}
          </div>
          {claim.denialReason && (
            <Alert
              variant={claim.status === 'rejected' || claim.status === 'denied' ? 'error' : 'info'}
              title={claim.status === 'rejected' ? 'Rejected by the clearinghouse' : 'Denied by the payer'}
            >
              {claim.denialReason}
              {claim.deniedAt ? ` · ${formatDate(claim.deniedAt)}` : ''}.{' '}
              {claim.status === 'rejected'
                ? 'Correct the claim and resubmit it.'
                : 'Review the denial; correct and appeal, or move the balance to the patient.'}
            </Alert>
          )}
          <dl className="bo-facts" aria-label="Claim details">
            <div>
              <dt>Patient</dt>
              <dd>
                <Link className="bo-link" to={`/billing/patients/${claim.patientId}`}>
                  {claim.patientName}
                </Link>
              </dd>
            </div>
            <div>
              <dt>MRN · Date of birth</dt>
              <dd>
                {claim.patientMrn ?? '—'} · {formatDate(claim.patientDob)}
              </dd>
            </div>
            <div>
              <dt>Date of service</dt>
              <dd>{formatDate(claim.dateOfService)}</dd>
            </div>
            <div>
              <dt>Rendering provider</dt>
              <dd>{claim.renderingProvider ?? 'Not linked to a visit'}</dd>
            </div>
            <div>
              <dt>Payer</dt>
              <dd>{claim.payerName ?? 'None'}</dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>{claim.submittedAt ? formatDate(claim.submittedAt) : 'Not yet'}</dd>
            </div>
            <div>
              <dt>Charges</dt>
              <dd>{formatCurrency(claim.totalAmount)}</dd>
            </div>
            <div>
              <dt>Paid (insurance · patient)</dt>
              <dd>
                {formatCurrency(claim.insurancePaid)} · {formatCurrency(claim.patientPaid)}
              </dd>
            </div>
            <div>
              <dt>Balance</dt>
              <dd>{SUBMITTABLE.slice(0, 2).includes(claim.status) ? 'Not billed' : formatCurrency(claim.balance)}</dd>
            </div>
          </dl>
        </div>

        {SUBMITTABLE.includes(claim.status) && (
          <Section
            title="Pre-submission checks"
            meta={
              scrub
                ? scrub.passed
                  ? 'All checks pass. The claim is ready to submit.'
                  : `${scrub.checks.filter((c) => !c.passed).length} of ${scrub.checks.length} checks fail.`
                : undefined
            }
          >
            <LoadState
              what="checks"
              loading={scrubLoad.loading}
              error={scrubLoad.error}
              onRetry={scrubLoad.reload}
              hasData={!!scrub}
            >
              {scrub && (
                <div className="bo-panel">
                  <Checklist scrub={scrub} />
                </div>
              )}
            </LoadState>
          </Section>
        )}

        <div>
          <Tabs
            label="Claim sections"
            idPrefix="claim"
            tabs={[
              { id: 'lines', label: 'Service lines', count: claim.lineItems.length },
              { id: 'dx', label: 'Diagnoses', count: dx.length },
              { id: 'notes', label: 'Notes', count: notes.length },
              { id: 'x12', label: 'X12' },
            ]}
            activeTab={tab}
            onChange={setTab}
          />
          <TabPanel active={tab === 'lines'} idPrefix="claim" tabId="lines" className="bo-stack">
            <Table label="Service lines">
              <TableHead>
                <TableRow>
                  <TableHeader>CPT</TableHeader>
                  <TableHeader>Description</TableHeader>
                  <TableHeader className="bo-num">Units</TableHeader>
                  <TableHeader className="bo-num">Charge</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {claim.lineItems.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>{l.cptCode}</TableCell>
                    <TableCell>{l.description || <span className="bo-muted">No description</span>}</TableCell>
                    <TableCell className="bo-num">{l.units}</TableCell>
                    <TableCell className="bo-num">{formatCurrency(l.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableHeader scope="row" colSpan={3}>
                    Total
                  </TableHeader>
                  <TableCell className="bo-num">
                    <strong>{formatCurrency(claim.totalAmount)}</strong>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TabPanel>

          <TabPanel active={tab === 'dx'} idPrefix="claim" tabId="dx" className="bo-stack">
            {canWrite && (
              <form className="bo-toolbar" onSubmit={addDiagnosis} noValidate>
                <Input
                  label="ICD-10 code"
                  value={icd}
                  onChange={(e) => {
                    setIcd(e.target.value);
                    setIcdError('');
                  }}
                  placeholder="E11.9"
                  error={icdError || undefined}
                  hint="Letter, two characters, optional decimal part"
                  autoComplete="off"
                  spellCheck={false}
                />
                <div className="bo-toolbar__grow">
                  <Input
                    label="Description (optional)"
                    value={icdDesc}
                    onChange={(e) => setIcdDesc(e.target.value)}
                    placeholder="Type 2 diabetes mellitus without complications"
                    fullWidth
                  />
                </div>
                <Button type="submit" loading={saving} disabled={!icd.trim()}>
                  Add diagnosis
                </Button>
              </form>
            )}
            <LoadState
              what="diagnoses"
              loading={dxLoad.loading}
              error={dxLoad.error}
              onRetry={dxLoad.reload}
              hasData={!!dxLoad.data}
              empty={dx.length === 0}
              emptyTitle="No diagnoses"
              emptyDescription="A claim needs at least one ICD-10 diagnosis before it can be submitted."
            >
              <Table label="Diagnoses">
                <TableHead>
                  <TableRow>
                    <TableHeader>Pointer</TableHeader>
                    <TableHeader>ICD-10</TableHeader>
                    <TableHeader>Description</TableHeader>
                    {canWrite && SUBMITTABLE.includes(claim.status) && (
                      <TableHeader visuallyHidden>Actions</TableHeader>
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dx.map((d, i) => (
                    <TableRow key={d.id}>
                      <TableCell>{String.fromCharCode(65 + i)}</TableCell>
                      <TableCell>{d.icdCode}</TableCell>
                      <TableCell>{d.description || <span className="bo-muted">No description</span>}</TableCell>
                      {canWrite && SUBMITTABLE.includes(claim.status) && (
                        <TableCell>
                          <div className="bo-row-actions">
                            <Button size="sm" variant="ghost" onClick={() => removeDiagnosis(d.id)}>
                              Remove <span className="cc-visually-hidden">{d.icdCode}</span>
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </LoadState>
          </TabPanel>

          <TabPanel active={tab === 'notes'} idPrefix="claim" tabId="notes" className="bo-stack">
            {canWrite && (
              <form className="bo-stack" onSubmit={addNote} noValidate>
                <Textarea
                  label="Add a note"
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setNoteError('');
                  }}
                  error={noteError || undefined}
                  rows={3}
                  fullWidth
                />
                <div>
                  <Button type="submit" loading={saving} disabled={!note.trim()}>
                    Add note
                  </Button>
                </div>
              </form>
            )}
            <LoadState
              what="notes"
              loading={notesLoad.loading}
              error={notesLoad.error}
              onRetry={notesLoad.reload}
              hasData={!!notesLoad.data}
              empty={notes.length === 0}
              emptyTitle="No notes on this claim"
            >
              <ul className="bo-stack bo-list-plain">
                {notes.map((n) => (
                  <li key={n.id} className="bo-note">
                    <p>{n.body}</p>
                    <footer>
                      {n.authorName ?? 'Staff'} · <time dateTime={n.createdAt}>{formatDateTime(n.createdAt)}</time>
                    </footer>
                  </li>
                ))}
              </ul>
            </LoadState>
          </TabPanel>

          <TabPanel active={tab === 'x12'} idPrefix="claim" tabId="x12" className="bo-stack">
            {x12Error && (
              <Alert
                variant="error"
                title="Couldn't build the X12 file"
                action={
                  <Button size="sm" variant="secondary" onClick={exportX12}>
                    Try again
                  </Button>
                }
              >
                {x12Error}
              </Alert>
            )}
            {x12 ? (
              <>
                <div className="bo-toolbar">
                  <p className="bo-section__meta">837P claim file for {claim.claimNumber}</p>
                  <div className="bo-toolbar__actions">
                    <Button size="sm" variant="secondary" onClick={copyX12}>
                      Copy
                    </Button>
                    <Button size="sm" variant="secondary" onClick={downloadX12}>
                      Download .x12
                    </Button>
                  </div>
                </div>
                <pre className="bo-pre" aria-label="X12 837P content">
                  {x12}
                </pre>
              </>
            ) : (
              !x12Error && (
                <div className="bo-panel bo-stack">
                  <p className="bo-muted bo-flush">Build the 837P file the clearinghouse receives for this claim.</p>
                  <div>
                    <Button variant="secondary" onClick={exportX12} loading={exporting}>
                      Export X12
                    </Button>
                  </div>
                </div>
              )
            )}
          </TabPanel>
        </div>
      </div>

      <Modal
        open={submitOpen}
        title={`Submit ${claim.claimNumber} to ${claim.payerName ?? 'the payer'}?`}
        description={`${claim.patientName} · ${formatDate(claim.dateOfService)} · ${formatCurrency(claim.totalAmount)}`}
        onClose={() => setSubmitOpen(false)}
        confirmLabel={claim.status === 'rejected' ? 'Resubmit claim' : 'Submit claim'}
        onConfirm={submit}
        confirmDisabled={!scrub?.passed}
        confirmLoading={submitting}
      >
        <div className="bo-stack">
          {submitError && (
            <Alert variant="error" title="Not submitted">
              {submitError}
            </Alert>
          )}
          {scrub ? (
            <>
              <Checklist scrub={scrub} />
              <p className="bo-muted bo-flush">
                {scrub.passed
                  ? 'The claim goes to the clearinghouse and its status changes to Submitted.'
                  : 'Fix the failing checks before submitting.'}
              </p>
            </>
          ) : (
            <p>Checking the claim…</p>
          )}
        </div>
      </Modal>
    </PageContainer>
  );
}
