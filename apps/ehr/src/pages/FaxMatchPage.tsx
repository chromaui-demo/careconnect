import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type FaxInbound } from '@careconnect/api-client';
import { Alert, Breadcrumb, Button } from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { PatientPickerDialog } from '../components/Dialogs';
import { LoadState, Section, StatusBadge, errorMessage, formatDateTime, useLoad } from '../components/backoffice';
import { normalizeFax } from './FaxPage';

export function FaxMatchPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const load = useLoad(useCallback(() => api.backoffice.getFax(id), [id]));
  const [picking, setPicking] = useState(false);
  const [filed, setFiled] = useState<FaxInbound | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fax = filed ?? load.data;

  const match = async (patientId: string) => {
    setPicking(false);
    setError(null);
    setBusy(true);
    try {
      const updated = await api.matchFax(id, patientId);
      const next = 'id' in updated ? (updated as unknown as FaxInbound) : await api.backoffice.getFax(id);
      setFiled(next);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    setBusy(true);
    try {
      const updated = await api.backoffice.unmatchFax(id);
      setFiled(null);
      load.setData(updated);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer title="Match a received fax">
      <Breadcrumb items={[{ label: 'Fax', href: '/fax' }, { label: 'Match a received fax' }]} />
      <div className="bo-page">
        <Section id="fax" title="Fax details">
          <LoadState
            what="this fax"
            loading={load.loading}
            error={load.error}
            onRetry={load.reload}
            hasData={!!load.data}
          >
            {fax && (
              <dl className="bo-facts">
                <div>
                  <dt>From</dt>
                  <dd className="bo-tabular">{normalizeFax(fax.senderFax) ?? fax.senderFax}</dd>
                </div>
                <div>
                  <dt>Received</dt>
                  <dd>{formatDateTime(fax.receivedAt)}</dd>
                </div>
                <div>
                  <dt>Pages</dt>
                  <dd>{fax.pages ?? '—'}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    <StatusBadge status={fax.status} />
                  </dd>
                </div>
                <div>
                  <dt>Filed to</dt>
                  <dd>
                    {fax.patientId && fax.patientName ? (
                      <Link className="bo-link" to={`/patients/${fax.patientId}`}>
                        {fax.patientName}
                      </Link>
                    ) : (
                      'Not filed'
                    )}
                  </dd>
                </div>
              </dl>
            )}
          </LoadState>
        </Section>

        {error && (
          <Alert variant="error" title="Couldn't update this fax">
            {error}
          </Alert>
        )}

        {filed && filed.status !== 'unmatched' ? (
          <Alert
            variant="success"
            title={`Filed to ${filed.patientName ?? 'the chart'}`}
            action={
              <div className="bo-row-actions">
                <Button size="sm" variant="secondary" onClick={undo} loading={busy}>
                  Undo
                </Button>
                <Button size="sm" variant="ghost" onClick={() => navigate('/fax')}>
                  Back to faxes
                </Button>
              </div>
            }
          >
            The fax is now in this patient's documents.
          </Alert>
        ) : (
          fax &&
          fax.status === 'unmatched' && (
            <div className="bo-row-actions">
              <Button variant="primary" onClick={() => setPicking(true)} loading={busy}>
                Choose patient
              </Button>
              <Button variant="secondary" onClick={() => navigate('/fax')}>
                Cancel
              </Button>
            </div>
          )
        )}
      </div>
      <PatientPickerDialog
        open={picking}
        onClose={() => setPicking(false)}
        onSelect={(p) => match(p.id)}
        title="Match fax to patient"
        confirmLabel="Match fax"
      />
    </PageContainer>
  );
}
