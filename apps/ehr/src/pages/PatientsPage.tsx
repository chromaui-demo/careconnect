import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type Patient } from '@careconnect/api-client';
import {
  Button,
  DataGrid,
  type DataGridColumn,
  EmptyState,
  Input,
  PageLoading,
  Pagination,
  PatientAvatar,
} from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { AddPatientDialog } from '../components/Dialogs';
import { LoadError, errorText } from '../components/frontdesk/LoadError';
import { dobWithAge, sexLabel } from '../components/frontdesk/format';
import '../components/frontdesk/frontdesk.css';

const PAGE_SIZE = 25;

export function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showAdd, setShowAdd] = useState(false);

  // Search after a short pause in typing, not on every keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 200);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    // Ignore responses that a newer search replaced, or a slow earlier one would overwrite the results.
    let current = true;
    setLoading(true);
    setError('');
    api
      .getPatients(query || undefined)
      .then((rows) => {
        if (!current) return;
        setPatients(rows);
        setPage(1);
      })
      .catch((e) => current && setError(errorText(e, 'Patients could not be loaded.')))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [query, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const totalPages = Math.max(1, Math.ceil(patients.length / PAGE_SIZE));
  const pageRows = patients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: DataGridColumn<Patient>[] = [
    {
      id: 'patient',
      header: 'Patient',
      accessor: (p) => (
        <span className="cc-patients__name">
          <PatientAvatar patient={p} size="sm" />
          <span>{`${p.lastName}, ${p.firstName}`}</span>
        </span>
      ),
      sortValue: (p) => `${p.lastName} ${p.firstName}`.toLowerCase(),
    },
    {
      id: 'mrn',
      header: 'MRN',
      accessor: (p) => <span className="cc-board__mrn">{p.mrn ?? '—'}</span>,
      sortValue: (p) => p.mrn ?? '',
    },
    {
      id: 'dob',
      header: 'Date of birth',
      accessor: (p) => <span className="cc-board__num">{dobWithAge(p.dateOfBirth)}</span>,
      sortValue: (p) => p.dateOfBirth,
    },
    { id: 'sex', header: 'Sex', accessor: (p) => sexLabel(p.gender) },
    { id: 'phone', header: 'Phone', accessor: (p) => <span className="cc-board__num">{p.phone || '—'}</span> },
    { id: 'email', header: 'Email', accessor: (p) => p.email || '—' },
  ];

  let body;
  if (loading && patients.length === 0) body = <PageLoading label="Loading patients…" />;
  else if (error) body = <LoadError title="Patients could not be loaded" message={error} onRetry={retry} />;
  else if (patients.length === 0)
    body = (
      <EmptyState
        headingLevel={2}
        title={query ? `No patients match “${query}”` : 'No patients yet'}
        description={
          query ? 'Check the spelling, or search by MRN, phone or date of birth.' : 'Add the first patient to start.'
        }
        action={
          <Button variant="secondary" onClick={() => setShowAdd(true)}>
            Add patient
          </Button>
        }
      />
    );
  else
    body = (
      <>
        <DataGrid
          label="Patients"
          columns={columns}
          rows={pageRows}
          rowKey={(p) => p.id}
          getRowHref={(p) => `/patient/${p.id}`}
          renderRowLink={({ href, ...props }) => <Link to={href} {...props} />}
        />
        {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
      </>
    );

  return (
    <PageContainer
      title="Patients"
      actions={
        <Button variant="primary" onClick={() => setShowAdd(true)}>
          Add patient
        </Button>
      }
    >
      <div className="cc-stack">
        <div className="cc-patients__toolbar">
          <Input
            id="patients-search"
            type="search"
            label="Search patients"
            placeholder="Name, MRN, phone or date of birth"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            fullWidth
          />
          <p className="cc-frontdesk__hint" role="status">
            {loading ? 'Searching…' : `${patients.length} ${patients.length === 1 ? 'patient' : 'patients'}`}
          </p>
        </div>
        {body}
      </div>
      <AddPatientDialog
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onCreated={(id) => navigate(`/patient/${id}`)}
      />
    </PageContainer>
  );
}
