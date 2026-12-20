import { useCallback, useState, type ComponentType, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type Questionnaire } from '@careconnect/api-client';
import {
  Badge,
  Button,
  Checkbox,
  Input,
  Modal,
  RadioGroup,
  Sidebar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { AddEmployeeDialog } from '../components/Dialogs';
import { useHasRole } from '../components/RequireRole';
import { LoadState, Section, errorMessage, sentenceCase, useLoad } from '../components/backoffice';

const SECTIONS = [
  { id: 'employees', label: 'Employees and providers' },
  { id: 'locations', label: 'Locations' },
  { id: 'services', label: 'Services' },
  { id: 'schedules', label: 'Provider schedules' },
  { id: 'insurance', label: 'Insurance payers' },
  { id: 'questionnaires', label: 'Intake questionnaires' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ROLE_LABELS: Record<string, string> = {
  CustomerSupport: 'Customer support',
};

function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h)) return hhmm;
  const d = new Date(2000, 0, 1, h, m || 0);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function EmployeesSection() {
  const canAdd = useHasRole(['Administrator']);
  const [adding, setAdding] = useState(false);
  const load = useLoad(useCallback(() => api.admin.getEmployees(), []));
  // Patients sign in to the portal with user accounts too; they are not staff.
  const staff = (load.data ?? []).filter((e) => e.role !== 'Patient');
  return (
    <Section
      id="employees"
      title="Employees and providers"
      meta={load.data ? `${staff.length} staff accounts` : undefined}
      actions={
        canAdd ? (
          <Button size="sm" variant="primary" onClick={() => setAdding(true)}>
            Add employee
          </Button>
        ) : undefined
      }
    >
      <LoadState
        what="employees"
        loading={load.loading}
        error={load.error}
        onRetry={load.reload}
        hasData={!!load.data}
        empty={staff.length === 0}
        emptyTitle="No staff accounts"
      >
        <Table label="Employees and providers">
          <TableHead>
            <TableRow>
              <TableHeader>Name</TableHeader>
              <TableHeader>Email</TableHeader>
              <TableHeader>Role</TableHeader>
              <TableHeader>Status</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {staff.map((e) => (
              <TableRow key={e.id}>
                <TableCell>
                  {e.firstName} {e.lastName}
                </TableCell>
                <TableCell>{e.email}</TableCell>
                <TableCell>{ROLE_LABELS[e.role] ?? e.role}</TableCell>
                <TableCell>
                  <Badge variant={e.active ? 'success' : 'default'}>{e.active ? 'Active' : 'Inactive'}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </LoadState>
      <AddEmployeeDialog open={adding} onClose={() => setAdding(false)} onCreated={load.reload} />
    </Section>
  );
}

function LocationsSection() {
  const load = useLoad(useCallback(() => api.admin.getLocations(), []));
  const rows = load.data ?? [];
  return (
    <Section id="locations" title="Locations">
      <LoadState
        what="locations"
        loading={load.loading}
        error={load.error}
        onRetry={load.reload}
        hasData={!!load.data}
        empty={rows.length === 0}
      >
        <Table label="Locations">
          <TableHead>
            <TableRow>
              <TableHeader>Name</TableHeader>
              <TableHeader>Address</TableHeader>
              <TableHeader>Phone</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((l) => (
              <TableRow key={l.id}>
                <TableCell>{l.name}</TableCell>
                <TableCell>{l.address || '—'}</TableCell>
                <TableCell className="bo-nowrap">{l.phone || '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </LoadState>
    </Section>
  );
}

function ServicesSection() {
  const load = useLoad(useCallback(() => api.admin.getServices(), []));
  const rows = load.data ?? [];
  return (
    <Section id="services" title="Services">
      <LoadState
        what="services"
        loading={load.loading}
        error={load.error}
        onRetry={load.reload}
        hasData={!!load.data}
        empty={rows.length === 0}
      >
        <Table label="Services">
          <TableHead>
            <TableRow>
              <TableHeader>Service</TableHeader>
              <TableHeader>Visit type</TableHeader>
              <TableHeader>Description</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.name}</TableCell>
                <TableCell>{s.mode === 'virtual' ? 'Video visit' : sentenceCase(s.mode)}</TableCell>
                <TableCell>{s.description || '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </LoadState>
    </Section>
  );
}

function SchedulesSection() {
  const load = useLoad(useCallback(() => api.admin.getSchedules(), []));
  const rows = load.data ?? [];
  return (
    <Section id="schedules" title="Provider schedules">
      <LoadState
        what="schedules"
        loading={load.loading}
        error={load.error}
        onRetry={load.reload}
        hasData={!!load.data}
        empty={rows.length === 0}
      >
        <Table label="Provider schedules">
          <TableHead>
            <TableRow>
              <TableHeader>Provider</TableHeader>
              <TableHeader>Location</TableHeader>
              <TableHeader>Day</TableHeader>
              <TableHeader>Hours</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.practitioner_name}</TableCell>
                <TableCell>{s.location_name}</TableCell>
                <TableCell>{DAYS[s.day_of_week]}</TableCell>
                <TableCell className="bo-nowrap">
                  {formatTime(s.start_time)} – {formatTime(s.end_time)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </LoadState>
    </Section>
  );
}

function InsuranceSection() {
  const load = useLoad(useCallback(() => api.admin.getInsurancePayers(), []));
  const rows = load.data ?? [];
  return (
    <Section id="insurance" title="Insurance payers">
      <LoadState
        what="payers"
        loading={load.loading}
        error={load.error}
        onRetry={load.reload}
        hasData={!!load.data}
        empty={rows.length === 0}
      >
        <Table label="Insurance payers">
          <TableHead>
            <TableRow>
              <TableHeader>Payer</TableHeader>
              <TableHeader>Payer ID</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.name}</TableCell>
                <TableCell className="bo-mono">{p.payer_id}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </LoadState>
    </Section>
  );
}

function QuestionnairesSection() {
  const { push } = useToast();
  const canEdit = useHasRole(['Administrator', 'Manager']);
  const load = useLoad(useCallback(() => api.admin.getQuestionnaires(), []));
  const [removing, setRemoving] = useState<Questionnaire | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rows = load.data ?? [];

  const deactivate = async () => {
    if (!removing) return;
    setBusy(true);
    setError(null);
    try {
      await api.admin.deleteQuestionnaire(removing.id);
      push(`${removing.title} deactivated.`, 'success');
      setRemoving(null);
      load.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Section id="questionnaires" title="Intake questionnaires" meta="Shown to patients before their visit.">
        <LoadState
          what="questionnaires"
          loading={load.loading}
          error={load.error}
          onRetry={load.reload}
          hasData={!!load.data}
          empty={rows.length === 0}
          emptyTitle="No questionnaires"
        >
          <Table label="Intake questionnaires">
            <TableHead>
              <TableRow>
                <TableHeader>Title</TableHeader>
                <TableHeader>Slug</TableHeader>
                <TableHeader visuallyHidden>Actions</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((q) => (
                <TableRow key={q.id}>
                  <TableCell>{q.title}</TableCell>
                  <TableCell className="bo-mono">{q.slug}</TableCell>
                  <TableCell>
                    {canEdit && (
                      <Button size="sm" variant="ghost" onClick={() => setRemoving(q)}>
                        Deactivate<span className="cc-visually-hidden"> {q.title}</span>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </LoadState>
      </Section>
      {canEdit && <QuestionnaireBuilder onCreated={load.reload} />}
      <Modal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Deactivate questionnaire?"
        description={removing ? `Patients will no longer be asked to complete “${removing.title}”.` : undefined}
        onConfirm={deactivate}
        confirmLabel="Deactivate"
        confirmVariant="danger"
        confirmLoading={busy}
      >
        {error && (
          <p className="bo-error" role="alert">
            {error}
          </p>
        )}
      </Modal>
    </>
  );
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function QuestionnaireBuilder({ onCreated }: { onCreated: () => void }) {
  const { push } = useToast();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [fieldLabel, setFieldLabel] = useState('');
  const [required, setRequired] = useState(true);
  const [fieldType, setFieldType] = useState('text');
  const [errors, setErrors] = useState<{ title?: string; slug?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!title.trim()) next.title = 'Enter a title.';
    if (!SLUG_PATTERN.test(slug))
      next.slug = 'Use lowercase letters, numbers and single hyphens, for example new-patient-intake.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await api.admin.createQuestionnaire({
        title: title.trim(),
        slug,
        schema: {
          pages: [
            {
              slug: 'page-1',
              title: title.trim(),
              fields: [
                { id: slug.replace(/-/g, '_'), type: fieldType, label: fieldLabel.trim() || title.trim(), required },
              ],
            },
          ],
        },
      });
      push(`${title.trim()} added.`, 'success');
      setTitle('');
      setSlug('');
      setFieldLabel('');
      onCreated();
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section id="new-questionnaire" title="Add a questionnaire">
      <form className="bo-form bo-form--narrow" onSubmit={create} noValidate>
        <Input
          label="Title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slug || slug === toSlug(title)) setSlug(toSlug(e.target.value));
          }}
          error={errors.title}
          required
          fullWidth
        />
        <Input
          label="Slug"
          hint="Used in the portal link."
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          error={errors.slug}
          required
          fullWidth
        />
        <Input label="First question" value={fieldLabel} onChange={(e) => setFieldLabel(e.target.value)} fullWidth />
        <RadioGroup
          label="Answer type"
          name="field-type"
          value={fieldType}
          onChange={(e) => setFieldType(e.target.value)}
          options={[
            { value: 'text', label: 'Short text' },
            { value: 'textarea', label: 'Long text' },
            { value: 'select', label: 'Dropdown' },
          ]}
        />
        <Checkbox label="Answer is required" checked={required} onChange={(e) => setRequired(e.target.checked)} />
        {errors.form && (
          <p className="bo-error" role="alert">
            Couldn't add the questionnaire: {errors.form}
          </p>
        )}
        <div>
          <Button type="submit" variant="primary" loading={saving}>
            Add questionnaire
          </Button>
        </div>
      </form>
    </Section>
  );
}

function toSlug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const SECTION_VIEWS: Record<SectionId, ComponentType> = {
  employees: EmployeesSection,
  locations: LocationsSection,
  services: ServicesSection,
  schedules: SchedulesSection,
  insurance: InsuranceSection,
  questionnaires: QuestionnairesSection,
};

export function AdminPage() {
  const { section: routeSection } = useParams();
  const navigate = useNavigate();
  const section: SectionId = SECTIONS.some((s) => s.id === routeSection) ? (routeSection as SectionId) : 'employees';
  const View = SECTION_VIEWS[section];

  return (
    <PageContainer title="Administration">
      <div className="bo-admin">
        <Sidebar
          label="Administration sections"
          items={SECTIONS.map((s) => ({ id: s.id, label: s.label, active: section === s.id }))}
          onItemSelect={(id) => navigate(`/admin/${id}`)}
        />
        <div className="bo-page">
          <View />
        </div>
      </div>
    </PageContainer>
  );
}
