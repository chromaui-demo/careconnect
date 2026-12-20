import { useCallback, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, useLocation, useParams } from 'react-router-dom';
import { api, type BillingRule } from '@careconnect/api-client';
import {
  Alert,
  Button,
  Input,
  Switch,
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
import { LoadState, Section, errorMessage, formatCurrency, useLoad } from '../../components/backoffice';
import { BILLING_WRITE_ROLES } from './permissions';

type MasterType = 'billing-providers' | 'rendering-providers' | 'service-facilities';

const MASTER_PAGES = [
  { to: '/billing/charge-masters', label: 'Charge master' },
  { to: '/billing/billing-providers', label: 'Billing providers' },
  { to: '/billing/rendering-providers', label: 'Rendering providers' },
  { to: '/billing/service-facilities', label: 'Service facilities' },
  { to: '/billing/tags', label: 'Tags' },
];

const MASTER_TITLES: Record<MasterType, { title: string; singular: string; extra: string; extraLabel: string }> = {
  'billing-providers': {
    title: 'Billing providers',
    singular: 'billing provider',
    extra: 'taxId',
    extraLabel: 'Tax ID',
  },
  'rendering-providers': {
    title: 'Rendering providers',
    singular: 'rendering provider',
    extra: 'specialty',
    extraLabel: 'Specialty',
  },
  'service-facilities': {
    title: 'Service facilities',
    singular: 'service facility',
    extra: 'address',
    extraLabel: 'Address',
  },
};

const ENGINE_TITLES: Record<string, string> = {
  'claim-submission': 'Claim submission rules',
  'patient-ar-pre-invoice': 'Patient AR pre-invoice rules',
  'non-insurance-payer-pre-invoice': 'Non-insurance payer pre-invoice rules',
};

function MasterNav() {
  return (
    <nav aria-label="Master data" className="bo-views">
      {MASTER_PAGES.map((p) => (
        <NavLink key={p.to} to={p.to} className="bo-view bo-view--link">
          {p.label}
        </NavLink>
      ))}
    </nav>
  );
}

function MasterShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PageContainer title={title}>
      <div className="bo-page">
        <MasterNav />
        {children}
      </div>
    </PageContainer>
  );
}

export function MasterDataPage() {
  const location = useLocation();
  const { push } = useToast();
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const type = location.pathname.split('/').filter(Boolean).pop() as MasterType;
  const meta = MASTER_TITLES[type] ?? MASTER_TITLES['billing-providers'];
  const [name, setName] = useState('');
  const [npi, setNpi] = useState('');
  const [extra, setExtra] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useLoad(
    useCallback(() => {
      if (type === 'rendering-providers') return api.billing.getRenderingProviders();
      if (type === 'service-facilities') return api.billing.getServiceFacilities();
      return api.billing.getBillingProviders();
    }, [type]),
  );
  const rows = load.data ?? [];

  const npiError = npi && !/^\d{10}$/.test(npi) ? 'An NPI is 10 digits.' : '';

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || npiError) {
      setError(!name.trim() ? 'Enter a name.' : npiError);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const data = { name: name.trim(), npi: npi || undefined, [meta.extra]: extra.trim() || undefined };
      if (type === 'rendering-providers') await api.billing.createRenderingProvider(data);
      else if (type === 'service-facilities') await api.billing.createServiceFacility(data);
      else await api.billing.createBillingProvider(data);
      push(`${name.trim()} added.`, 'success');
      setName('');
      setNpi('');
      setExtra('');
      load.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MasterShell title={meta.title}>
      <Section title={`All ${meta.title.toLowerCase()}`} meta={load.data ? `${rows.length} active` : undefined}>
        <LoadState
          what={meta.title.toLowerCase()}
          loading={load.loading}
          error={load.error}
          onRetry={load.reload}
          hasData={!!load.data}
          empty={rows.length === 0}
          emptyTitle={`No ${meta.title.toLowerCase()} yet`}
        >
          <Table label={meta.title}>
            <TableHead>
              <TableRow>
                <TableHeader>Name</TableHeader>
                <TableHeader>NPI</TableHeader>
                <TableHeader>{meta.extraLabel}</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.name}</TableCell>
                  <TableCell className="bo-mono">{r.npi ?? <span className="bo-muted">—</span>}</TableCell>
                  <TableCell>
                    {(r as unknown as Record<string, string | undefined>)[meta.extra] ?? (
                      <span className="bo-muted">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </LoadState>
      </Section>
      {canWrite && (
        <Section title={`Add a ${meta.singular}`}>
          <form className="bo-panel bo-form" onSubmit={add} noValidate>
            {error && (
              <Alert variant="error" className="bo-form__full">
                {error}
              </Alert>
            )}
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required fullWidth />
            <Input
              label="NPI (optional)"
              inputMode="numeric"
              value={npi}
              onChange={(e) => setNpi(e.target.value.replace(/\D/g, '').slice(0, 10))}
              error={npiError || undefined}
              fullWidth
            />
            <Input
              label={`${meta.extraLabel} (optional)`}
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              fullWidth
            />
            <div className="bo-form__full">
              <Button type="submit" variant="secondary" loading={saving}>
                Add {meta.singular}
              </Button>
            </div>
          </form>
        </Section>
      )}
    </MasterShell>
  );
}

export function ChargeMastersPage() {
  const { push } = useToast();
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const [cpt, setCpt] = useState('');
  const [desc, setDesc] = useState('');
  const [amt, setAmt] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const load = useLoad(useCallback(() => api.billing.getChargeMasters(), []));
  const items = load.data ?? [];

  const cptError = cpt && !/^[0-9]{4}[0-9A-Z]$/.test(cpt) ? 'Five characters, e.g. 99213.' : '';
  const amtError = amt && !(Number(amt) > 0) ? 'Enter an amount greater than $0.00.' : '';

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!cpt || !desc.trim() || !amt || cptError || amtError) {
      setError('Enter a CPT code, a description and a default charge.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.billing.createChargeMaster({ cptCode: cpt, description: desc.trim(), defaultAmount: Number(amt) });
      push(`${cpt} added to the charge master.`, 'success');
      setCpt('');
      setDesc('');
      setAmt('');
      load.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MasterShell title="Charge master">
      <Section title="Charges" meta={load.data ? `${items.length} active codes` : undefined}>
        <LoadState
          what="charge master"
          loading={load.loading}
          error={load.error}
          onRetry={load.reload}
          hasData={!!load.data}
          empty={items.length === 0}
          emptyTitle="No charges yet"
        >
          <Table label="Charge master">
            <TableHead>
              <TableRow>
                <TableHeader>CPT</TableHeader>
                <TableHeader>Description</TableHeader>
                <TableHeader className="bo-num">Default charge</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="bo-mono">{i.cptCode}</TableCell>
                  <TableCell>{i.description}</TableCell>
                  <TableCell className="bo-num">{formatCurrency(i.defaultAmount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </LoadState>
      </Section>
      {canWrite && (
        <Section title="Add a charge">
          <form className="bo-panel bo-form" onSubmit={add} noValidate>
            {error && (
              <Alert variant="error" className="bo-form__full">
                {error}
              </Alert>
            )}
            <Input
              label="CPT code"
              value={cpt}
              onChange={(e) => setCpt(e.target.value.toUpperCase().slice(0, 5))}
              error={cptError || undefined}
              required
              fullWidth
            />
            <Input label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} required fullWidth />
            <Input
              label="Default charge (USD)"
              inputMode="decimal"
              value={amt}
              onChange={(e) => setAmt(e.target.value)}
              error={amtError || undefined}
              required
              fullWidth
            />
            <div className="bo-form__full">
              <Button type="submit" variant="secondary" loading={saving}>
                Add charge
              </Button>
            </div>
          </form>
        </Section>
      )}
    </MasterShell>
  );
}

export function TagsPage() {
  const load = useLoad(useCallback(() => api.billing.getTags(), []));
  const tags = load.data ?? [];
  return (
    <MasterShell title="Tags">
      <Section title="Claim tags" meta="Rules and billers apply tags to claims to group work.">
        <LoadState
          what="tags"
          loading={load.loading}
          error={load.error}
          onRetry={load.reload}
          hasData={!!load.data}
          empty={tags.length === 0}
          emptyTitle="No tags yet"
        >
          <Table label="Claim tags">
            <TableHead>
              <TableRow>
                <TableHeader>Tag</TableHeader>
                <TableHeader>Colour</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {tags.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{t.name}</TableCell>
                  <TableCell>
                    <span className="bo-swatch" style={{ background: t.color }} aria-hidden />
                    <span className="bo-tabular">{t.color}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </LoadState>
      </Section>
    </MasterShell>
  );
}

function describeActions(rule: BillingRule): string {
  const actions = (rule.actions ?? []) as Array<{ type?: string; field?: string; value?: string; tag?: string }>;
  if (actions.length === 0) return 'No actions';
  return actions
    .map((a) =>
      a.type === 'setField'
        ? `Set ${a.field} to ${a.value}`
        : a.type === 'applyTag'
          ? `Tag "${a.tag}"`
          : (a.type ?? 'Action'),
    )
    .join('; ');
}

export function RulesPage() {
  const { engine = 'claim-submission' } = useParams<{ engine: string }>();
  const { push } = useToast();
  const canWrite = useHasRole(BILLING_WRITE_ROLES);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const load = useLoad(useCallback(() => api.billing.getRules(engine), [engine]));
  const rules = load.data ?? [];
  const title = ENGINE_TITLES[engine] ?? `${engine.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())} rules`;

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter a rule name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.billing.createRule(engine, { name: name.trim(), actions: [], sortOrder: rules.length + 1 });
      push(`Rule "${name.trim()}" added. It has no actions until one is configured.`, 'success');
      setName('');
      load.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (rule: BillingRule) => {
    try {
      await api.billing.updateRule(engine, rule.id, { enabled: !rule.enabled } as Partial<BillingRule>);
      load.reload();
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  return (
    <PageContainer title={title}>
      <div className="bo-page">
        <nav aria-label="Rule sets" className="bo-views">
          {Object.entries(ENGINE_TITLES).map(([slug, label]) => (
            <NavLink key={slug} to={`/billing/rules/${slug}`} className="bo-view bo-view--link">
              {label.replace(/ rules$/, '')}
            </NavLink>
          ))}
        </nav>
        <Section title="Rules, in run order" meta="Rules run top to bottom on each claim.">
          <LoadState
            what="rules"
            loading={load.loading}
            error={load.error}
            onRetry={load.reload}
            hasData={!!load.data}
            empty={rules.length === 0}
            emptyTitle="No rules in this set"
          >
            <Table label={title}>
              <TableHead>
                <TableRow>
                  <TableHeader className="bo-num">Order</TableHeader>
                  <TableHeader>Rule</TableHeader>
                  <TableHeader>What it does</TableHeader>
                  <TableHeader>Enabled</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {rules.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="bo-num">{r.sortOrder}</TableCell>
                    <TableCell>{r.name}</TableCell>
                    <TableCell className="bo-small">{describeActions(r)}</TableCell>
                    <TableCell>
                      {canWrite ? (
                        <Switch
                          label={r.enabled ? 'On' : 'Off'}
                          aria-label={`${r.name} enabled`}
                          checked={r.enabled}
                          onChange={() => toggle(r)}
                        />
                      ) : r.enabled ? (
                        'On'
                      ) : (
                        'Off'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LoadState>
        </Section>
        {canWrite && (
          <Section title="Add a rule">
            <form className="bo-panel bo-toolbar" onSubmit={add} noValidate>
              <div className="bo-toolbar__grow">
                <Input
                  label="Rule name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={error || undefined}
                  required
                  fullWidth
                />
              </div>
              <Button type="submit" variant="secondary" loading={saving}>
                Add rule
              </Button>
            </form>
          </Section>
        )}
      </div>
    </PageContainer>
  );
}
