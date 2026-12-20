import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Appointment, type PatientSummary } from '@careconnect/api-client';
import {
  Badge,
  Button,
  DataGrid,
  type DataGridColumn,
  Skeleton,
  appointmentStatusBadge,
} from '@careconnect/design-system';
import { PatientChartLayout } from '../components/frontdesk/PatientChartLayout';
import { LoadError, errorText } from '../components/frontdesk/LoadError';
import {
  formatDay,
  formatDayTime,
  modeLabel,
  parseTime,
  providerLabel,
  statusLabel,
} from '../components/frontdesk/format';

function SummaryBlock({
  id,
  title,
  loading,
  empty,
  children,
}: {
  id: string;
  title: string;
  loading: boolean;
  empty?: string | false;
  children?: ReactNode;
}) {
  return (
    <section className="cc-summary__block" aria-labelledby={id}>
      <h2 id={id} className="cc-summary__title">
        {title}
      </h2>
      {loading ? <Skeleton height={14} width="70%" /> : empty ? <p className="cc-summary__empty">{empty}</p> : children}
    </section>
  );
}

function ClinicalSummary({ patientId }: { patientId: string }) {
  const [summary, setSummary] = useState<PatientSummary | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSummary(await api.getPatientSummary(patientId));
    } catch (e) {
      setError(errorText(e, 'The clinical summary could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <LoadError title="Clinical summary unavailable" message={error} onRetry={() => void load()} />;

  const s = summary;
  const upcoming = s?.upcomingVisit;
  return (
    <div className="cc-summary">
      <SummaryBlock
        id="sum-allergies"
        title="Allergies"
        loading={loading}
        empty={!s?.allergies.length && 'None recorded'}
      >
        <ul className="cc-summary__list">
          {s?.allergies.map((a) => (
            <li key={a}>
              <Badge variant="error">{a}</Badge>
            </li>
          ))}
        </ul>
      </SummaryBlock>
      <SummaryBlock id="sum-problems" title="Problems" loading={loading} empty={!s?.problems.length && 'None recorded'}>
        <ul className="cc-summary__list cc-summary__list--plain">
          {s?.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </SummaryBlock>
      <SummaryBlock
        id="sum-meds"
        title="Medications"
        loading={loading}
        empty={!s?.medications.length && 'None recorded'}
      >
        <ul className="cc-summary__list cc-summary__list--plain">
          {s?.medications.slice(0, 6).map((m) => (
            <li key={m.name}>
              {m.name}
              {m.dosage && <span className="cc-summary__sub"> · {m.dosage}</span>}
            </li>
          ))}
          {s && s.medications.length > 6 && <li className="cc-summary__sub">and {s.medications.length - 6} more</li>}
        </ul>
      </SummaryBlock>
      <SummaryBlock
        id="sum-coverage"
        title="Coverage"
        loading={loading}
        empty={!s?.coverages.length && 'Self-pay · no coverage on file'}
      >
        <ul className="cc-summary__list cc-summary__list--plain">
          {s?.coverages.map((c) => (
            <li key={`${c.payerName}-${c.rank}`}>
              {c.payerName}
              <span className="cc-summary__sub">
                {' '}
                · {c.rank === 1 ? 'Primary' : c.rank === 2 ? 'Secondary' : `Rank ${c.rank}`}
                {c.memberId ? ` · ${c.memberId}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </SummaryBlock>
      <SummaryBlock id="sum-upcoming" title="Upcoming visit" loading={loading} empty={!upcoming && 'Nothing booked'}>
        {upcoming && (
          <p className="cc-summary__upcoming">
            <Link to={`/visit/${upcoming.id}`}>{formatDayTime(upcoming.scheduledTime)}</Link>
            <span className="cc-summary__sub">
              {upcoming.reasonForVisit} · {modeLabel(upcoming.serviceMode)}
              {upcoming.provider ? ` · ${upcoming.provider}` : ''}
            </span>
          </p>
        )}
      </SummaryBlock>
    </div>
  );
}

export function PatientDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const columns: DataGridColumn<Appointment>[] = [
    {
      id: 'date',
      header: 'Date',
      accessor: (a) => <span className="cc-board__num">{formatDay(a.scheduledTime, { year: 'numeric' })}</span>,
      sortValue: (a) => parseTime(a.scheduledTime)?.toISOString() ?? '',
    },
    { id: 'reason', header: 'Reason', accessor: (a) => a.reasonForVisit },
    {
      id: 'type',
      header: 'Visit type',
      accessor: (a) => `${a.visitType ? `${a.visitType} · ` : ''}${modeLabel(a.serviceMode)}`,
    },
    { id: 'provider', header: 'Provider', accessor: (a) => providerLabel(a.provider) },
    {
      id: 'status',
      header: 'Status',
      accessor: (a) => (
        <Badge variant={appointmentStatusBadge(a.status)} dot>
          {statusLabel(a.status)}
        </Badge>
      ),
      sortValue: (a) => a.status,
    },
  ];

  return (
    <PatientChartLayout
      section="overview"
      actions={
        <Button variant="secondary" onClick={() => navigate(`/visits/add?patient=${encodeURIComponent(id ?? '')}`)}>
          New walk-in
        </Button>
      }
    >
      {({ patient, visits, visitsError, reloadVisits }) => (
        <div className="cc-stack cc-stack--lg">
          <ClinicalSummary patientId={patient.id} />
          <section className="cc-stack cc-stack--sm" aria-labelledby="visit-history">
            <h2 id="visit-history" className="cc-frontdesk__section-title">
              Visit history
            </h2>
            {visitsError ? (
              <LoadError title="Visits could not be loaded" message={visitsError} onRetry={reloadVisits} />
            ) : (
              <DataGrid
                label="Visit history"
                columns={columns}
                rows={visits}
                rowKey={(a) => a.id}
                emptyMessage="No visits yet."
                getRowHref={(a) => `/visit/${a.id}`}
                renderRowLink={({ href, ...props }) => <Link to={href} {...props} />}
              />
            )}
          </section>
        </div>
      )}
    </PatientChartLayout>
  );
}
