import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, type OrderKind } from '@careconnect/api-client';
import {
  Alert,
  Button,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import {
  LoadState,
  Section,
  StatusBadge,
  errorMessage,
  formatDate,
  formatDateTime,
  useLoad,
} from '../components/backoffice';

interface ModuleConfig {
  kind: OrderKind;
  title: string;
  noun: string;
  nameLabel: string;
  namePlaceholder: string;
  extra?: { label: string; options: string[] };
}

const MODULES: Record<OrderKind, ModuleConfig> = {
  'external-labs': {
    kind: 'external-labs',
    title: 'External lab orders',
    noun: 'lab order',
    nameLabel: 'Test',
    namePlaceholder: 'HbA1c',
    extra: { label: 'Performing lab', options: ['Northfield Reference Lab', 'Cedar Valley Diagnostics'] },
  },
  'inhouse-labs': {
    kind: 'inhouse-labs',
    title: 'In-house lab orders',
    noun: 'lab order',
    nameLabel: 'Test',
    namePlaceholder: 'Rapid strep',
  },
  radiology: {
    kind: 'radiology',
    title: 'Radiology orders',
    noun: 'imaging order',
    nameLabel: 'Study',
    namePlaceholder: 'Chest X-ray, 2 views',
    extra: { label: 'Modality', options: ['XR', 'CT', 'MR', 'US'] },
  },
};

function LabsModulePage({ config }: { config: ModuleConfig }) {
  const { push } = useToast();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [encounterId, setEncounterId] = useState('');
  const [name, setName] = useState('');
  const [extra, setExtra] = useState(config.extra?.options[0] ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const ordersLoad = useLoad(useCallback(() => api.backoffice.getOrders(config.kind), [config.kind]));
  const encountersLoad = useLoad(useCallback(() => api.backoffice.getOpenEncounters(config.kind), [config.kind]));
  const orders = useMemo(() => ordersLoad.data ?? [], [ordersLoad.data]);
  const statuses = useMemo(() => [...new Set(orders.map((o) => o.status))].sort(), [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false;
      if (!q) return true;
      return `${o.patientName} ${o.patientMrn ?? ''} ${o.testName ?? o.studyName ?? ''}`.toLowerCase().includes(q);
    });
  }, [orders, query, status]);

  const order = async (e: FormEvent) => {
    e.preventDefault();
    if (!encounterId || !name.trim()) {
      setError(`Choose the visit and enter the ${config.nameLabel.toLowerCase()}.`);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const n = name.trim();
      if (config.kind === 'external-labs') await api.createExternalLab(encounterId, { testName: n, labName: extra });
      else if (config.kind === 'inhouse-labs') await api.createInhouseLab(encounterId, { testName: n });
      else await api.createRadiologyOrder(encounterId, { studyName: n, modality: extra });
      const enc = encountersLoad.data?.find((x) => x.id === encounterId);
      push(`${n} ordered for ${enc?.patientName ?? 'the patient'}.`, 'success');
      setName('');
      ordersLoad.reload();
    } catch (err) {
      setError(errorMessage(err, 'The order was not placed.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer title={config.title}>
      <div className="bo-page">
        <Section
          id="orders"
          title="Orders"
          meta={ordersLoad.data ? `${filtered.length} of ${orders.length} ${config.noun}s` : undefined}
        >
          <div className="bo-toolbar" role="search" aria-label={`Filter ${config.noun}s`}>
            <div className="bo-toolbar__grow">
              <Input
                label="Search"
                type="search"
                placeholder={`Patient, MRN or ${config.nameLabel.toLowerCase()}`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                fullWidth
              />
            </div>
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: 'all', label: 'All statuses' },
                ...statuses.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) })),
              ]}
            />
          </div>
          <LoadState
            what={`${config.noun}s`}
            loading={ordersLoad.loading}
            error={ordersLoad.error}
            onRetry={ordersLoad.reload}
            hasData={!!ordersLoad.data}
            empty={filtered.length === 0}
            emptyTitle={orders.length === 0 ? `No ${config.noun}s yet` : `No ${config.noun}s match`}
            emptyDescription={
              orders.length === 0 ? 'Orders placed from a visit appear here.' : 'Clear the search or status filter.'
            }
          >
            <Table label={config.title}>
              <TableHead>
                <TableRow>
                  <TableHeader>{config.nameLabel}</TableHeader>
                  <TableHeader>Patient</TableHeader>
                  <TableHeader>Visit</TableHeader>
                  {config.extra && <TableHeader>{config.extra.label}</TableHeader>}
                  <TableHeader>Ordered</TableHeader>
                  <TableHeader>Status</TableHeader>
                  {config.kind !== 'external-labs' && <TableHeader>Result</TableHeader>}
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell>{o.testName ?? o.studyName}</TableCell>
                    <TableCell>
                      <span className="bo-cell-stack">
                        <Link className="bo-link" to={`/patient/${o.patientId}`}>
                          {o.patientName}
                        </Link>
                        <span>MRN {o.patientMrn ?? '—'}</span>
                      </span>
                    </TableCell>
                    <TableCell className="bo-nowrap">{formatDate(o.visitDate)}</TableCell>
                    {config.extra && <TableCell>{o.labName ?? o.modality ?? '—'}</TableCell>}
                    <TableCell className="bo-nowrap">{formatDateTime(o.orderedAt)}</TableCell>
                    <TableCell>
                      <StatusBadge status={o.status} />
                    </TableCell>
                    {config.kind !== 'external-labs' && (
                      <TableCell>
                        {o.resultValue
                          ? `${o.resultValue} ${o.resultUnit ?? ''}`
                          : (o.resultSummary ?? <span className="bo-muted">Pending</span>)}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LoadState>
        </Section>

        <Section title={`Place a ${config.noun}`} meta="Orders attach to an open visit.">
          <form className="bo-panel bo-form" onSubmit={order} noValidate>
            {error && (
              <Alert variant="error" className="bo-form__full">
                {error}
              </Alert>
            )}
            <LoadState
              what="open visits"
              loading={encountersLoad.loading}
              error={encountersLoad.error}
              onRetry={encountersLoad.reload}
              hasData={!!encountersLoad.data}
            >
              <Select
                label="Visit"
                value={encounterId}
                onChange={(e) => setEncounterId(e.target.value)}
                fullWidth
                options={[
                  {
                    value: '',
                    label: (encountersLoad.data ?? []).length ? 'Choose an open visit' : 'No open visits',
                  },
                  ...(encountersLoad.data ?? []).map((enc) => ({
                    value: enc.id,
                    label: `${enc.patientName} · ${enc.patientMrn ?? 'no MRN'} · ${formatDate(enc.visitDate)}`,
                  })),
                ]}
              />
            </LoadState>
            <Input
              label={config.nameLabel}
              placeholder={config.namePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              fullWidth
            />
            {config.extra && (
              <Select
                label={config.extra.label}
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                options={config.extra.options.map((o) => ({ value: o, label: o }))}
                fullWidth
              />
            )}
            <div className="bo-form__full">
              <Button type="submit" variant="primary" loading={saving} disabled={!encounterId || !name.trim()}>
                Place order
              </Button>
            </div>
          </form>
        </Section>
      </div>
    </PageContainer>
  );
}

export function ExternalLabsPage() {
  return <LabsModulePage config={MODULES['external-labs']} />;
}

export function InhouseLabsPage() {
  return <LabsModulePage config={MODULES['inhouse-labs']} />;
}

export function RadiologyPage() {
  return <LabsModulePage config={MODULES.radiology} />;
}
