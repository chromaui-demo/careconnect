import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, type Location, type Patient } from '@careconnect/api-client';
import { Alert, Button, DatePicker, Input, RadioGroup, Select, useToast } from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { PatientMatches } from '../components/frontdesk/PatientMatches';
import { dobWithAge, fullName } from '../components/frontdesk/format';
import '../components/frontdesk/frontdesk.css';

type Who = 'existing' | 'new';

const SEX_OPTIONS = [
  { value: '', label: 'Select…' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'unknown', label: 'Not recorded' },
];

/** Front-desk walk-in: find the patient's chart (or register them), then record the visit. */
export function AddVisitPage() {
  const navigate = useNavigate();
  const { push } = useToast();
  const today = new Date().toLocaleDateString('en-CA');

  const [who, setWho] = useState<Who>('existing');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Patient[]>([]);
  const [searchError, setSearchError] = useState(false);
  const [selected, setSelected] = useState<Patient | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState('');
  const [phone, setPhone] = useState('');
  const [matches, setMatches] = useState<Patient[]>([]);

  const [reason, setReason] = useState('');
  const [mode, setMode] = useState('in-person');
  const [locationId, setLocationId] = useState('');
  const [providerId, setProviderId] = useState('');
  const [locations, setLocations] = useState<Location[]>([]);
  const [providers, setProviders] = useState<Array<{ id: string; firstName: string; lastName: string }>>([]);
  const [optionsError, setOptionsError] = useState(false);

  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadOptions = useCallback(() => {
    setOptionsError(false);
    Promise.all([api.admin.getLocations(), api.admin.getProviders()])
      .then(([locs, provs]) => {
        setLocations(locs);
        setProviders(provs);
        setLocationId((current) => current || (locs.length === 1 ? locs[0].id : ''));
      })
      .catch(() => setOptionsError(true));
  }, []);
  useEffect(loadOptions, [loadOptions]);

  // Started from a patient's chart: that patient is preselected.
  const [params] = useSearchParams();
  const preselect = params.get('patient');
  useEffect(() => {
    if (!preselect) return;
    api
      .getPatient(preselect)
      .then((p) => {
        setWho('existing');
        setSelected(p);
        setSearch(fullName(p));
      })
      .catch(() => undefined);
  }, [preselect]);

  // Existing-patient search: name, MRN, phone or date of birth.
  useEffect(() => {
    if (who !== 'existing' || search.trim().length < 2) {
      setResults([]);
      return;
    }
    let current = true;
    const timer = window.setTimeout(() => {
      api
        .getPatients(search.trim())
        .then((rows) => {
          if (!current) return;
          setResults(rows.slice(0, 8));
          setSearchError(false);
        })
        .catch(() => current && setSearchError(true));
    }, 200);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [who, search]);

  // New patient: look for an existing chart with the same name and date of birth (or phone) while typing.
  useEffect(() => {
    if (who !== 'new' || !dob || (!firstName.trim() && !lastName.trim() && !phone.trim())) {
      setMatches([]);
      return;
    }
    let current = true;
    const timer = window.setTimeout(() => {
      api
        .findPatientMatches({ firstName: firstName.trim(), lastName: lastName.trim(), dateOfBirth: dob, phone })
        .then((rows) => current && setMatches(rows))
        .catch(() => current && setMatches([]));
    }, 300);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [who, firstName, lastName, dob, phone]);

  const problems = {
    patient: who === 'existing' && !selected ? 'Find and select the patient, or register a new patient.' : undefined,
    firstName: who === 'new' && !firstName.trim() ? 'Enter a first name.' : undefined,
    lastName: who === 'new' && !lastName.trim() ? 'Enter a last name.' : undefined,
    dob:
      who === 'new' && !dob
        ? 'Enter a date of birth.'
        : who === 'new' && dob > today
          ? 'Date of birth can’t be in the future.'
          : undefined,
    sex: who === 'new' && !sex ? 'Choose sex, or “Not recorded”.' : undefined,
    phone:
      who === 'new' && phone && phone.replace(/\D/g, '').length < 10 ? 'Enter a 10-digit phone number.' : undefined,
    reason: reason.trim() ? undefined : 'Enter the reason for the visit.',
    location: locationId ? undefined : 'Choose a location.',
    provider: providerId ? undefined : 'Choose a provider.',
  };
  const shown: Partial<typeof problems> = touched ? problems : {};

  const choosePatient = (p: Patient) => {
    setWho('existing');
    setSelected(p);
    setSearch(fullName(p));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (Object.values(problems).some(Boolean) || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const appt = await api.walkIn({
        ...(who === 'existing' && selected
          ? { patientId: selected.id }
          : {
              firstName: firstName.trim(),
              lastName: lastName.trim(),
              dateOfBirth: dob,
              gender: sex,
              phone: phone.trim() || undefined,
            }),
        reasonForVisit: reason.trim(),
        serviceMode: mode,
        locationId,
        providerId,
        scheduledTime: new Date().toISOString(),
      });
      push(`Walk-in created for ${fullName(appt.patient)}. They’re checked in.`, 'success');
      navigate(`/visit/${appt.id}`);
    } catch (e) {
      setError(e instanceof Error && e.message && e.message !== 'Invalid request' ? e.message : 'Try again.');
      setSubmitting(false);
    }
  };

  return (
    <PageContainer title="New walk-in">
      <form className="cc-frontdesk__page-form" onSubmit={submit} noValidate>
        {error && (
          <Alert variant="error" title="Walk-in not created">
            {error}
          </Alert>
        )}
        <section className="cc-frontdesk__section" aria-labelledby="walk-in-patient">
          <h2 id="walk-in-patient" className="cc-frontdesk__section-title">
            Patient
          </h2>
          <RadioGroup
            name="walk-in-who"
            label="Has this patient been here before?"
            layout="horizontal"
            value={who}
            onChange={(e) => setWho(e.target.value as Who)}
            options={[
              { value: 'existing', label: 'Existing patient' },
              { value: 'new', label: 'New patient' },
            ]}
          />
          {who === 'existing' ? (
            <div className="cc-frontdesk__form">
              <Input
                id="walk-in-search"
                type="search"
                label="Find patient"
                placeholder="Name, MRN, phone or date of birth"
                hint="Type at least 2 characters."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelected(null);
                }}
                error={shown.patient}
                fullWidth
              />
              {selected ? (
                <div className="cc-frontdesk__selected">
                  <div>
                    <p className="cc-frontdesk__selected-name">{fullName(selected)}</p>
                    <p className="cc-frontdesk__hint">
                      {selected.mrn ? `${selected.mrn} · ` : ''}DOB {dobWithAge(selected.dateOfBirth)}
                      {selected.phone ? ` · ${selected.phone}` : ''}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSelected(null);
                      setSearch('');
                    }}
                  >
                    Change patient
                  </Button>
                </div>
              ) : searchError ? (
                <Alert variant="error">Patients could not be searched. Check the connection and type again.</Alert>
              ) : search.trim().length >= 2 && results.length === 0 ? (
                <p className="cc-frontdesk__hint" role="status">
                  No patients match “{search.trim()}”.{' '}
                  <button type="button" className="cc-frontdesk__link-button" onClick={() => setWho('new')}>
                    Register a new patient
                  </button>
                </p>
              ) : (
                results.length > 0 && <PatientMatches matches={results} onSelect={choosePatient} selectLabel="Select" />
              )}
            </div>
          ) : (
            <div className="cc-frontdesk__form">
              <div className="cc-frontdesk__form-row">
                <Input
                  id="walk-in-first-name"
                  label="First name"
                  required
                  autoComplete="off"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  error={shown.firstName}
                  fullWidth
                />
                <Input
                  id="walk-in-last-name"
                  label="Last name"
                  required
                  autoComplete="off"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  error={shown.lastName}
                  fullWidth
                />
              </div>
              <div className="cc-frontdesk__form-row">
                <DatePicker
                  id="walk-in-dob"
                  label="Date of birth"
                  required
                  max={today}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  error={shown.dob}
                  fullWidth
                />
                <Select
                  id="walk-in-sex"
                  label="Sex"
                  required
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                  options={SEX_OPTIONS}
                  error={shown.sex}
                  fullWidth
                />
              </div>
              <Input
                id="walk-in-phone"
                label="Phone (optional)"
                type="tel"
                autoComplete="off"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={shown.phone}
                fullWidth
              />
              {matches.length > 0 && (
                <div className="cc-frontdesk__matches" role="status">
                  <p className="cc-frontdesk__matches-title">
                    {matches.length === 1
                      ? 'This patient may already have a chart'
                      : 'These patients may already have a chart'}
                  </p>
                  <p className="cc-frontdesk__hint">Use the existing chart so the visit joins the patient’s history.</p>
                  <PatientMatches matches={matches} onSelect={choosePatient} openInNewTab />
                </div>
              )}
            </div>
          )}
        </section>

        <section className="cc-frontdesk__section" aria-labelledby="walk-in-visit">
          <h2 id="walk-in-visit" className="cc-frontdesk__section-title">
            Visit
          </h2>
          {optionsError && (
            <Alert
              variant="error"
              action={
                <Button size="sm" variant="secondary" onClick={loadOptions}>
                  Try again
                </Button>
              }
            >
              Locations and providers could not be loaded.
            </Alert>
          )}
          <div className="cc-frontdesk__form">
            <Input
              id="walk-in-reason"
              label="Reason for visit"
              required
              placeholder="e.g. Sore throat for 3 days"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              error={shown.reason}
              fullWidth
            />
            <RadioGroup
              name="walk-in-mode"
              label="In person or video"
              layout="horizontal"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              options={[
                { value: 'in-person', label: 'In person' },
                { value: 'virtual', label: 'Video visit' },
              ]}
            />
            <div className="cc-frontdesk__form-row">
              <Select
                id="walk-in-location"
                label="Location"
                required
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                options={[
                  { value: '', label: 'Choose a location' },
                  ...locations.map((l) => ({ value: l.id, label: l.name })),
                ]}
                error={shown.location}
                fullWidth
              />
              <Select
                id="walk-in-provider"
                label="Provider"
                required
                value={providerId}
                onChange={(e) => setProviderId(e.target.value)}
                options={[
                  { value: '', label: 'Choose a provider' },
                  ...providers.map((p) => ({ value: p.id, label: `Dr. ${p.firstName} ${p.lastName}` })),
                ]}
                error={shown.provider}
                fullWidth
              />
            </div>
          </div>
        </section>

        <div className="cc-frontdesk__form-actions">
          <Button type="submit" variant="primary" loading={submitting}>
            Create walk-in
          </Button>
          <Link className="cc-frontdesk__text-link" to="/visits">
            Cancel
          </Link>
        </div>
        <p className="cc-frontdesk__hint">The patient is checked in as soon as the walk-in is created.</p>
      </form>
    </PageContainer>
  );
}
