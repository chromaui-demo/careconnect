import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { api, type Appointment, type Patient } from '@careconnect/api-client';
import { EmptyState, PageLoading } from '@careconnect/design-system';
import { PageContainer } from '../../shell/Page';
import { PatientBanner, type PatientBannerProps } from '../PatientBanner';
import { ageFromDob, formatDob, fullName, localDateKey, parseTime, sexLabel, statusLabel } from './format';
import { LoadError, errorText, isNotFound } from './LoadError';
import './frontdesk.css';
import { usePageTitle } from '../../shell/usePageTitle';

export type ChartSection = 'overview' | 'info' | 'docs' | 'logs';

export interface PatientChartContext {
  patient: Patient;
  /** This patient's visits, newest first. */
  visits: Appointment[];
  visitsError: string;
  reloadVisits: () => void;
}

const SECTIONS: Array<{ key: ChartSection; label: string; path: (id: string) => string }> = [
  { key: 'overview', label: 'Overview', path: (id) => `/patient/${id}` },
  { key: 'info', label: 'Demographics', path: (id) => `/patient/${id}/info` },
  { key: 'docs', label: 'Documents', path: (id) => `/patient/${id}/docs` },
  { key: 'logs', label: 'Action log', path: (id) => `/patient/${id}/action-logs` },
];

const newestFirst = (a: Appointment, b: Appointment) =>
  (parseTime(b.scheduledTime)?.getTime() ?? 0) - (parseTime(a.scheduledTime)?.getTime() ?? 0);

/**
 * Patient chart frame: one header (name, MRN, DOB and age, sex, today's visit
 * if there is one), section navigation, and loading, not-found and error states.
 */
export function PatientChartLayout({
  section,
  actions,
  children,
}: {
  section: ChartSection;
  actions?: ReactNode;
  children: (ctx: PatientChartContext) => ReactNode;
}) {
  const { id = '' } = useParams<{ id: string }>();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'not-found' | 'error'>('loading');
  const [error, setError] = useState('');
  const [visits, setVisits] = useState<Appointment[]>([]);
  const [visitsError, setVisitsError] = useState('');

  const loadPatient = useCallback(async () => {
    setState('loading');
    try {
      setPatient(await api.getPatient(id));
      setState('ready');
    } catch (e) {
      if (isNotFound(e)) setState('not-found');
      else {
        setError(errorText(e, 'The chart could not be loaded.'));
        setState('error');
      }
    }
  }, [id]);

  const loadVisits = useCallback(async () => {
    setVisitsError('');
    try {
      const all = await api.getAppointments();
      setVisits(all.filter((a) => a.patientId === id).sort(newestFirst));
    } catch (e) {
      setVisitsError(errorText(e, 'Visits could not be loaded.'));
    }
  }, [id]);

  useEffect(() => {
    void loadPatient();
    void loadVisits();
  }, [loadPatient, loadVisits]);

  usePageTitle(patient && `${patient.firstName} ${patient.lastName} · Chart`);

  if (state === 'loading')
    return (
      <PageContainer title="Patient chart">
        <PageLoading label="Loading chart…" />
      </PageContainer>
    );
  if (state === 'not-found')
    return (
      <PageContainer title="Patient not found">
        <EmptyState
          headingLevel={2}
          title="This patient doesn’t exist"
          description="The link may be out of date. Search for the patient instead."
          action={
            <Link className="cc-frontdesk__text-link" to="/patients">
              Search patients
            </Link>
          }
        />
      </PageContainer>
    );
  if (state === 'error' || !patient)
    return (
      <PageContainer title="Patient chart">
        <LoadError
          title="The chart could not be loaded"
          message={error}
          onRetry={() => void loadPatient()}
          backTo="/patients"
          backLabel="Back to patients"
        />
      </PageContainer>
    );

  const today = localDateKey();
  const todaysVisit = visits.find((v) => {
    const d = parseTime(v.scheduledTime);
    return d && localDateKey(d) === today && v.status !== 'cancelled';
  });
  const current = SECTIONS.find((s) => s.key === section)!;

  return (
    <PageContainer>
      <div className="cc-chart">
        <nav aria-label="Breadcrumb" className="cc-chart__crumbs">
          <Link to="/patients">Patients</Link>
          <span aria-hidden="true">/</span>
          {section === 'overview' ? (
            <span aria-current="page">{fullName(patient)}</span>
          ) : (
            <>
              <Link to={`/patient/${id}`}>{fullName(patient)}</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{current.label}</span>
            </>
          )}
        </nav>
        <PatientBanner
          className="cc-chart__banner"
          headingLevel="h1"
          name={fullName(patient)}
          mrn={patient.mrn ?? '—'}
          dob={formatDob(patient.dateOfBirth)}
          age={ageFromDob(patient.dateOfBirth) ?? 0}
          sex={sexLabel(patient.gender)}
          status={todaysVisit ? (todaysVisit.status as PatientBannerProps['status']) : null}
          statusLabel={todaysVisit ? statusLabel(todaysVisit.status) : undefined}
          details={
            <>
              {patient.phone && (
                <span>
                  <span className="cc-chart__detail-label">Phone</span> {patient.phone}
                </span>
              )}
              {todaysVisit && (
                <Link className="cc-chart__today-link" to={`/visit/${todaysVisit.id}`}>
                  Today’s visit: {todaysVisit.reasonForVisit}
                </Link>
              )}
            </>
          }
          actions={actions}
        />
        <nav aria-label="Chart sections" className="cc-chart__nav">
          {SECTIONS.map((s) => (
            <NavLink key={s.key} to={s.path(id)} end className="cc-chart__nav-link">
              {s.label}
            </NavLink>
          ))}
        </nav>
        {children({ patient, visits, visitsError, reloadVisits: () => void loadVisits() })}
      </div>
    </PageContainer>
  );
}
