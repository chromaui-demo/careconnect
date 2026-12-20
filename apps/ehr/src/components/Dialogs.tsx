import { useEffect, useId, useState, type FormEvent } from 'react';
import { api, type Patient } from '@careconnect/api-client';
import { Alert, DatePicker, Input, Modal, PasswordInput, Select, useToast } from '@careconnect/design-system';
import { PatientMatches } from './frontdesk/PatientMatches';
import './frontdesk/frontdesk.css';

const SEX_OPTIONS = [
  { value: '', label: 'Select…' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'unknown', label: 'Not recorded' },
];

type PatientFields = { firstName: string; lastName: string; dob: string; sex: string; phone: string; email: string };
const EMPTY_PATIENT: PatientFields = { firstName: '', lastName: '', dob: '', sex: '', phone: '', email: '' };

function patientProblems(f: PatientFields) {
  const today = new Date().toLocaleDateString('en-CA');
  return {
    firstName: f.firstName.trim() ? undefined : 'Enter a first name.',
    lastName: f.lastName.trim() ? undefined : 'Enter a last name.',
    dob: !f.dob ? 'Enter a date of birth.' : f.dob > today ? 'Date of birth can’t be in the future.' : undefined,
    sex: f.sex ? undefined : 'Choose sex, or “Not recorded”.',
    phone: f.phone && f.phone.replace(/\D/g, '').length < 10 ? 'Enter a 10-digit phone number.' : undefined,
    email: f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ? 'Enter an email like name@example.com.' : undefined,
  };
}

/**
 * Registers a patient. Before creating a chart it looks for existing patients
 * with the same date of birth and name (or phone), so the desk can open the
 * existing chart instead of creating a duplicate.
 */
export function AddPatientDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const { push } = useToast();
  const formId = useId();
  const [fields, setFields] = useState<PatientFields>(EMPTY_PATIENT);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [matches, setMatches] = useState<Patient[] | null>(null);

  const problems = patientProblems(fields);
  const shown: Partial<typeof problems> = touched ? problems : {};
  const dirty = Object.values(fields).some((v) => v.trim() !== '');
  const set = (key: keyof PatientFields) => (value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    // Identity changed: matches found for the old details no longer apply.
    if (key === 'firstName' || key === 'lastName' || key === 'dob' || key === 'phone') setMatches(null);
  };

  const reset = () => {
    setFields(EMPTY_PATIENT);
    setTouched(false);
    setError('');
    setMatches(null);
  };
  const close = () => {
    reset();
    onClose();
  };

  const create = async () => {
    setSaving(true);
    setError('');
    try {
      const { id, mrn } = await api.createPatient({
        firstName: fields.firstName.trim(),
        lastName: fields.lastName.trim(),
        dateOfBirth: fields.dob,
        gender: fields.sex,
        phone: fields.phone.trim() || undefined,
        email: fields.email.trim() || undefined,
      });
      push(`${fields.firstName.trim()} ${fields.lastName.trim()} added${mrn ? ` as ${mrn}` : ''}.`, 'success');
      reset();
      onClose();
      onCreated(id);
    } catch (e) {
      setError(
        e instanceof Error && e.message && e.message !== 'Invalid request'
          ? e.message
          : 'Check the details and try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (Object.values(problems).some(Boolean) || saving) return;
    if (matches && matches.length > 0) {
      // The desk has seen the possible matches and chose to create a new chart.
      await create();
      return;
    }
    setSaving(true);
    setError('');
    try {
      const found = await api.findPatientMatches({
        firstName: fields.firstName.trim(),
        lastName: fields.lastName.trim(),
        dateOfBirth: fields.dob,
        phone: fields.phone.trim(),
      });
      setSaving(false);
      if (found.length > 0) {
        setMatches(found);
        return;
      }
      await create();
    } catch {
      setSaving(false);
      setError('Couldn’t check for existing patients. Try again.');
    }
  };

  const hasMatches = !!matches && matches.length > 0;

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add patient"
      description="All fields are required unless marked optional."
      formId={formId}
      confirmLabel={hasMatches ? 'Create new patient anyway' : 'Add patient'}
      confirmLoading={saving}
      dirty={dirty}
    >
      <form id={formId} className="cc-frontdesk__form" onSubmit={submit} noValidate>
        {error && (
          <Alert variant="error" title="Patient not added">
            {error}
          </Alert>
        )}
        <div className="cc-frontdesk__form-row">
          <Input
            id="add-patient-first-name"
            label="First name"
            autoComplete="off"
            required
            value={fields.firstName}
            onChange={(e) => set('firstName')(e.target.value)}
            error={shown.firstName}
            fullWidth
          />
          <Input
            id="add-patient-last-name"
            label="Last name"
            autoComplete="off"
            required
            value={fields.lastName}
            onChange={(e) => set('lastName')(e.target.value)}
            error={shown.lastName}
            fullWidth
          />
        </div>
        <div className="cc-frontdesk__form-row">
          <DatePicker
            id="add-patient-dob"
            label="Date of birth"
            required
            max={new Date().toLocaleDateString('en-CA')}
            value={fields.dob}
            onChange={(e) => set('dob')(e.target.value)}
            error={shown.dob}
            fullWidth
          />
          <Select
            id="add-patient-sex"
            label="Sex"
            required
            value={fields.sex}
            onChange={(e) => set('sex')(e.target.value)}
            options={SEX_OPTIONS}
            error={shown.sex}
          />
        </div>
        <div className="cc-frontdesk__form-row">
          <Input
            id="add-patient-phone"
            label="Phone (optional)"
            type="tel"
            autoComplete="off"
            value={fields.phone}
            onChange={(e) => set('phone')(e.target.value)}
            error={shown.phone}
            fullWidth
          />
          <Input
            id="add-patient-email"
            label="Email (optional)"
            type="email"
            autoComplete="off"
            value={fields.email}
            onChange={(e) => set('email')(e.target.value)}
            error={shown.email}
            fullWidth
          />
        </div>
        {hasMatches && (
          <div className="cc-frontdesk__matches" role="alert">
            <p className="cc-frontdesk__matches-title">
              {matches!.length === 1
                ? 'This patient may already have a chart'
                : 'These patients may already have a chart'}
            </p>
            <p className="cc-frontdesk__hint">
              Open the existing chart instead of creating a duplicate. Create a new patient only if none of these is the
              same person.
            </p>
            <PatientMatches
              matches={matches!}
              selectLabel="Open chart"
              showViewLink={false}
              onSelect={(p) => {
                reset();
                onClose();
                onCreated(p.id);
              }}
            />
          </div>
        )}
      </form>
    </Modal>
  );
}

export function AddTaskDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const formId = useId();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('normal');
  const [dueDate, setDueDate] = useState('');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientsError, setPatientsError] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setPatientsError(false);
    api
      .getPatients()
      .then(setPatients)
      .catch(() => setPatientsError(true));
  }, [open]);

  const reset = () => {
    setTitle('');
    setDescription('');
    setPriority('normal');
    setDueDate('');
    setPatientId('');
    setTouched(false);
    setError('');
  };
  const close = () => {
    reset();
    onClose();
  };

  const titleError = touched && !title.trim() ? 'Enter what needs to be done.' : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!title.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      await api.createTask({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        patientId: patientId || undefined,
        dueDate: dueDate || undefined,
      });
      reset();
      onCreated();
      onClose();
    } catch {
      setError('The task was not created. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="New task"
      formId={formId}
      confirmLabel="Create task"
      confirmLoading={saving}
      dirty={!!(title || description || patientId || dueDate)}
    >
      <form id={formId} className="cc-frontdesk__form" onSubmit={submit} noValidate>
        {error && <Alert variant="error">{error}</Alert>}
        <Input
          id="task-title"
          label="Task"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={titleError}
          fullWidth
        />
        <Input
          id="task-description"
          label="Details (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          fullWidth
        />
        <div className="cc-frontdesk__form-row">
          <Select
            id="task-priority"
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            options={[
              { value: 'normal', label: 'Routine' },
              { value: 'high', label: 'High priority' },
            ]}
          />
          <DatePicker
            id="task-due"
            label="Due date (optional)"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            fullWidth
          />
        </div>
        <Select
          id="task-patient"
          label="Patient (optional)"
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
          error={patientsError ? 'Patients could not be loaded. Close and reopen to try again.' : undefined}
          options={[
            { value: '', label: 'No patient' },
            ...patients.map((p) => ({
              value: p.id,
              label: `${p.lastName}, ${p.firstName} · ${p.mrn ?? ''} · DOB ${p.dateOfBirth}`,
            })),
          ]}
        />
      </form>
    </Modal>
  );
}

export function AddEmployeeDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const formId = useId();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Staff');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const problems = {
    firstName: firstName.trim() ? undefined : 'Enter a first name.',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : 'Enter an email like name@example.com.',
    password: password.length >= 12 ? undefined : 'Use at least 12 characters.',
  };
  const shown: Partial<typeof problems> = touched
    ? problems
    : { password: password.length > 0 ? problems.password : undefined };

  const reset = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setRole('Staff');
    setPassword('');
    setTouched(false);
    setError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (Object.values(problems).some(Boolean) || saving) return;
    setSaving(true);
    setError('');
    try {
      await api.admin.createEmployee({
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role,
        password,
      });
      reset();
      onCreated();
      onClose();
    } catch (e) {
      setError(
        e instanceof Error && e.message && e.message !== 'Invalid request'
          ? e.message
          : 'The employee was not added. Try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Add employee"
      formId={formId}
      confirmLabel="Add employee"
      confirmLoading={saving}
      dirty={!!(firstName || lastName || email || password)}
    >
      <form id={formId} className="cc-frontdesk__form" onSubmit={submit} noValidate>
        {error && <Alert variant="error">{error}</Alert>}
        <div className="cc-frontdesk__form-row">
          <Input
            id="employee-first-name"
            label="First name"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            error={shown.firstName}
            fullWidth
          />
          <Input
            id="employee-last-name"
            label="Last name (optional)"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            fullWidth
          />
        </div>
        <Input
          id="employee-email"
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={shown.email}
          fullWidth
        />
        <PasswordInput
          id="employee-password"
          label="Initial password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="At least 12 characters. Share it with the employee securely."
          error={shown.password}
          autoComplete="new-password"
        />
        <Select
          id="employee-role"
          label="Role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          options={[
            { value: 'Staff', label: 'Staff' },
            { value: 'Provider', label: 'Provider' },
            { value: 'Administrator', label: 'Administrator' },
          ]}
          fullWidth
        />
      </form>
    </Modal>
  );
}

/**
 * Chooses a patient for a document or result. Picking a row selects it; the
 * footer button confirms, so one stray click can't file to the wrong chart.
 * API unchanged: `onSelect` runs once the choice is confirmed, then `onClose`.
 */
export function PatientPickerDialog({
  open,
  onClose,
  onSelect,
  title = 'Select patient',
  confirmLabel = 'Select patient',
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (patient: Patient) => void;
  title?: string;
  /** Label of the confirming button, e.g. "Match result". */
  confirmLabel?: string;
}) {
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selected, setSelected] = useState<Patient | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setSelected(null);
      return;
    }
    // Ignore responses for a search the user has already typed past.
    let current = true;
    setLoadError(false);
    api
      .getPatients(search || undefined)
      .then((rows) => {
        if (current) setPatients(rows);
      })
      .catch(() => {
        if (current) setLoadError(true);
      });
    return () => {
      current = false;
    };
  }, [open, search]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      confirmLabel={selected ? `${confirmLabel}: ${selected.firstName} ${selected.lastName}` : confirmLabel}
      confirmDisabled={!selected}
      onConfirm={() => {
        if (!selected) return;
        onSelect(selected);
        onClose();
      }}
    >
      <div className="cc-frontdesk__form">
        <Input
          id="patient-picker-search"
          type="search"
          label="Search patients"
          placeholder="Name, MRN, phone or date of birth"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          fullWidth
        />
        {loadError ? (
          <Alert variant="error">Patients could not be loaded. Change the search to try again.</Alert>
        ) : patients.length === 0 ? (
          <p className="cc-frontdesk__hint">No patients match this search.</p>
        ) : (
          <div className="cc-picker" role="radiogroup" aria-label="Patients">
            {patients.map((p) => (
              <label key={p.id} className="cc-picker__option" data-selected={selected?.id === p.id || undefined}>
                <input
                  type="radio"
                  name="patient-picker"
                  checked={selected?.id === p.id}
                  onChange={() => setSelected(p)}
                />
                <span className="cc-picker__name">
                  {p.firstName} {p.lastName}
                </span>
                <span className="cc-picker__meta">
                  {p.mrn ? `${p.mrn} · ` : ''}DOB {p.dateOfBirth}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

/** Options for location, provider and service filters, each with one "All" entry first. */
export function useFilterOptions() {
  const [locations, setLocations] = useState<Array<{ value: string; label: string }>>([
    { value: 'all', label: 'All locations' },
  ]);
  const [providers, setProviders] = useState<Array<{ value: string; label: string }>>([
    { value: 'all', label: 'All providers' },
  ]);
  const [services, setServices] = useState<Array<{ value: string; label: string }>>([
    { value: 'all', label: 'All services' },
  ]);

  useEffect(() => {
    // A failed list leaves only its "All" option; the board still works unfiltered.
    api.admin
      .getLocations()
      .then((rows) =>
        setLocations([
          { value: 'all', label: 'All locations' },
          ...rows.map((l) => ({ value: l.name, label: l.name })),
        ]),
      )
      .catch(() => undefined);
    // Not getEmployees: that list is admin-only, which left clinical staff
    // with no providers to filter the tracking board by.
    api.admin
      .getProviders()
      .then((rows) =>
        setProviders([
          { value: 'all', label: 'All providers' },
          ...rows.map((e) => ({ value: e.id, label: `Dr. ${e.firstName} ${e.lastName}` })),
        ]),
      )
      .catch(() => undefined);
    api.admin
      .getServices()
      .then((rows) =>
        setServices([{ value: 'all', label: 'All services' }, ...rows.map((s) => ({ value: s.name, label: s.name }))]),
      )
      .catch(() => undefined);
  }, []);

  return { locations, providers, services };
}
