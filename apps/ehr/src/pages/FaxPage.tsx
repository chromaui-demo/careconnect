import { useCallback, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@careconnect/api-client';
import {
  Button,
  Input,
  Select,
  TabPanel,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { LoadState, Section, StatusBadge, errorMessage, formatDateTime, useLoad } from '../components/backoffice';

/** Accepts 10 digits, optionally with a leading 1 and any punctuation. */
export function normalizeFax(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  const ten = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (ten.length !== 10) return null;
  return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
}

function InboundFaxes() {
  const load = useLoad(useCallback(() => api.getFaxInbound(), []));
  const rows = load.data ?? [];
  const unmatched = rows.filter((f) => f.status === 'unmatched').length;
  return (
    <Section id="inbound" title="Received faxes" meta={load.data ? `${unmatched} to match to a chart` : undefined}>
      <LoadState
        what="received faxes"
        loading={load.loading}
        error={load.error}
        onRetry={load.reload}
        hasData={!!load.data}
        empty={rows.length === 0}
        emptyTitle="No faxes received"
        emptyDescription="Faxes sent to the practice number appear here."
      >
        <Table label="Received faxes">
          <TableHead>
            <TableRow>
              <TableHeader>Received</TableHeader>
              <TableHeader>From</TableHeader>
              <TableHeader className="bo-num">Pages</TableHeader>
              <TableHeader>Status</TableHeader>
              <TableHeader>Patient</TableHeader>
              <TableHeader visuallyHidden>Actions</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="bo-nowrap">{formatDateTime(f.receivedAt)}</TableCell>
                <TableCell className="bo-nowrap bo-tabular">{normalizeFax(f.senderFax) ?? f.senderFax}</TableCell>
                <TableCell className="bo-num">{f.pages ?? '—'}</TableCell>
                <TableCell>
                  <StatusBadge status={f.status} />
                </TableCell>
                <TableCell>
                  {f.patientId && f.patientName ? (
                    <Link className="bo-link" to={`/patients/${f.patientId}`}>
                      {f.patientName}
                    </Link>
                  ) : (
                    <span className="bo-muted">Not filed</span>
                  )}
                </TableCell>
                <TableCell>
                  {f.status === 'unmatched' && (
                    <Link className="bo-link" to={`/fax/inbound/${f.id}/match`}>
                      Match to chart<span className="cc-visually-hidden"> (fax from {f.senderFax})</span>
                    </Link>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </LoadState>
    </Section>
  );
}

function SendFaxForm({ onSent }: { onSent: () => void }) {
  const { push } = useToast();
  const patients = useLoad(useCallback(() => api.getPatients(), []));
  const [fax, setFax] = useState('');
  const [subject, setSubject] = useState('Medical records');
  const [pages, setPages] = useState('1');
  const [patientId, setPatientId] = useState('');
  const [errors, setErrors] = useState<{ fax?: string; subject?: string; pages?: string; form?: string }>({});
  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    const normalized = normalizeFax(fax);
    if (!normalized) next.fax = 'Enter a 10-digit fax number, for example (555) 201-4400.';
    if (!subject.trim()) next.subject = 'Enter a subject so the recipient knows what this is.';
    const pageCount = Number(pages);
    if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 200)
      next.pages = 'Enter a whole number of pages from 1 to 200.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSending(true);
    try {
      await api.sendFax({
        recipientFax: normalized!,
        subject: subject.trim(),
        pages: pageCount,
        patientId: patientId || undefined,
      });
      push(`Fax queued to ${normalized}.`, 'success');
      setFax('');
      setPages('1');
      setPatientId('');
      onSent();
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setSending(false);
    }
  };

  return (
    <Section id="send" title="Send a fax">
      <form className="bo-form" onSubmit={submit} noValidate>
        <Input
          label="Recipient fax number"
          inputMode="tel"
          autoComplete="off"
          value={fax}
          onChange={(e) => setFax(e.target.value)}
          error={errors.fax}
          required
        />
        <Input
          label="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          error={errors.subject}
          required
        />
        <Input
          label="Pages"
          type="number"
          min={1}
          max={200}
          value={pages}
          onChange={(e) => setPages(e.target.value)}
          error={errors.pages}
          required
        />
        <Select
          label="About patient (optional)"
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
          disabled={!patients.data}
          options={[
            { value: '', label: patients.data ? 'No patient' : 'Loading patients…' },
            ...(patients.data ?? []).map((p) => ({ value: p.id, label: `${p.firstName} ${p.lastName}` })),
          ]}
        />
        {errors.form && (
          <p className="bo-form__full bo-error" role="alert">
            Couldn't send the fax: {errors.form}
          </p>
        )}
        <div className="bo-form__full">
          <Button type="submit" variant="primary" loading={sending}>
            Send fax
          </Button>
        </div>
      </form>
    </Section>
  );
}

function SentFaxes({ reloadKey }: { reloadKey: number }) {
  // reloadKey re-runs the load after a new fax is sent.
  const load = useLoad(useCallback(() => api.getFaxOutbound(), [reloadKey])); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = load.data ?? [];
  return (
    <Section id="sent" title="Sent faxes">
      <LoadState
        what="sent faxes"
        loading={load.loading}
        error={load.error}
        onRetry={load.reload}
        hasData={!!load.data}
        empty={rows.length === 0}
        emptyTitle="No faxes sent yet"
      >
        <Table label="Sent faxes">
          <TableHead>
            <TableRow>
              <TableHeader>Sent</TableHeader>
              <TableHeader>To</TableHeader>
              <TableHeader>Patient</TableHeader>
              <TableHeader>Subject</TableHeader>
              <TableHeader className="bo-num">Pages</TableHeader>
              <TableHeader>Status</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="bo-nowrap">{formatDateTime(f.sentAt ?? f.createdAt ?? null)}</TableCell>
                <TableCell className="bo-nowrap bo-tabular">{normalizeFax(f.recipientFax) ?? f.recipientFax}</TableCell>
                <TableCell>{f.patientName ?? <span className="bo-muted">—</span>}</TableCell>
                <TableCell>{f.subject ?? '—'}</TableCell>
                <TableCell className="bo-num">{f.pages ?? '—'}</TableCell>
                <TableCell>
                  <StatusBadge status={f.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </LoadState>
    </Section>
  );
}

export function FaxPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'outbound' ? 'outbound' : 'inbound';
  const [reloadKey, setReloadKey] = useState(0);
  return (
    <PageContainer title="Fax">
      <Tabs
        label="Fax"
        idPrefix="fax"
        tabs={[
          { id: 'inbound', label: 'Received' },
          { id: 'outbound', label: 'Sent' },
        ]}
        activeTab={tab}
        onChange={(t) => setParams(t === 'inbound' ? {} : { tab: t }, { replace: true })}
      />
      <TabPanel idPrefix="fax" tabId="inbound" active={tab === 'inbound'}>
        <div className="bo-page">
          <InboundFaxes />
        </div>
      </TabPanel>
      <TabPanel idPrefix="fax" tabId="outbound" active={tab === 'outbound'}>
        <div className="bo-page">
          <SendFaxForm onSent={() => setReloadKey((k) => k + 1)} />
          <SentFaxes reloadKey={reloadKey} />
        </div>
      </TabPanel>
    </PageContainer>
  );
}
