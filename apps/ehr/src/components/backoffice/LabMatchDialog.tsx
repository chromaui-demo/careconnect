import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, type LabMatchCandidate, type UnsolicitedLab } from '@careconnect/api-client';
import { Alert, Checkbox, Input, Modal } from '@careconnect/design-system';
import { BackofficeLineChart, chartColors } from '../charts/BackofficeCharts';
import { LoadState } from './LoadState';
import { errorMessage, formatDate, sentenceCase } from './format';
import { useLoad } from './useLoad';

function Agreement({ same, label }: { same: boolean | null; label: string }) {
  if (same === null) return <span className="bo-muted">Not reported</span>;
  return (
    <span className={same ? 'bo-compare__match' : 'bo-compare__mismatch'}>
      {same ? 'Matches' : 'Differs'}
      <span className="cc-visually-hidden"> ({label})</span>
    </span>
  );
}

function normalize(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Match an outside lab result to a chart. Candidates are listed with the lab's
 * identifiers beside the chart's, the selected chart's earlier results of the
 * same test are plotted, and nothing is filed until the match is confirmed.
 */
export function LabMatchDialog({
  result,
  onClose,
  onMatched,
}: {
  result: UnsolicitedLab;
  onClose: () => void;
  onMatched: (matched: UnsolicitedLab) => void;
}) {
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');
  const [extra, setExtra] = useState<LabMatchCandidate[]>([]);
  const [override, setOverride] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const candidatesLoad = useLoad(useCallback(() => api.backoffice.getLabMatchCandidates(result.id), [result.id]));

  // Searching all patients adds charts the identifier lookup didn't suggest.
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setExtra([]);
      return;
    }
    let current = true;
    const t = window.setTimeout(() => {
      api
        .getPatients(q)
        .then((rows) => {
          if (!current) return;
          setExtra(
            rows.map((p) => ({
              id: p.id,
              name: `${p.firstName} ${p.lastName}`,
              dateOfBirth: p.dateOfBirth,
              sex: p.gender,
              phone: p.phone ?? null,
              mrn: p.mrn ?? null,
              nameMatch:
                normalize(`${p.firstName} ${p.lastName}`) === normalize(result.reportedName ?? result.patientName),
              dobMatch: Boolean(result.reportedDob) && p.dateOfBirth === result.reportedDob,
              sexMatch: !result.reportedSex || p.gender === result.reportedSex,
            })),
          );
        })
        .catch(() => current && setExtra([]));
    }, 250);
    return () => {
      current = false;
      window.clearTimeout(t);
    };
  }, [search, result]);

  const candidates = useMemo(() => {
    const base = candidatesLoad.data?.candidates ?? [];
    const seen = new Set(base.map((c) => c.id));
    return [...base, ...extra.filter((c) => !seen.has(c.id))];
  }, [candidatesLoad.data, extra]);
  const selected = candidates.find((c) => c.id === selectedId) ?? null;
  const mismatch = selected ? !selected.nameMatch || !selected.dobMatch || !selected.sexMatch : false;

  const historyLoad = useLoad(
    useCallback(
      () => (selectedId ? api.backoffice.getLabHistory(result.id, selectedId) : Promise.resolve(null)),
      [result.id, selectedId],
    ),
  );
  const history = historyLoad.data;

  const confirm = async () => {
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      const matched = await api.backoffice.matchLab(result.id, selected.id);
      onMatched(matched);
    } catch (err) {
      setError(errorMessage(err, 'The result was not matched.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      size="lg"
      title={`Match ${result.testName} result to a chart`}
      description={`Reported for ${result.reportedName ?? result.patientName} · received ${formatDate(result.receivedAt)}`}
      onClose={onClose}
      confirmLabel={selected ? `File to ${selected.name}${selected.mrn ? ` (${selected.mrn})` : ''}` : 'Choose a chart'}
      onConfirm={confirm}
      confirmDisabled={!selected || (mismatch && !override)}
      confirmLoading={saving}
    >
      <div className="bo-stack">
        {error && <Alert variant="error">{error}</Alert>}
        <LoadState
          what="possible charts"
          loading={candidatesLoad.loading}
          error={candidatesLoad.error}
          onRetry={candidatesLoad.reload}
          hasData={!!candidatesLoad.data}
        >
          <fieldset className="bo-candidates">
            <legend className="bo-section__meta">
              {candidates.length
                ? 'Charts with the same name or date of birth. Choose one to compare.'
                : 'No chart shares this name or date of birth. Search all patients below.'}
            </legend>
            {candidates.map((c) => (
              <label key={c.id} className="bo-candidate">
                <input
                  type="radio"
                  name="lab-match-chart"
                  value={c.id}
                  checked={selectedId === c.id}
                  onChange={() => {
                    setSelectedId(c.id);
                    setOverride(false);
                  }}
                />
                <span>
                  <strong>{c.name}</strong>
                  <span className="bo-candidate__meta">
                    {' '}
                    · MRN {c.mrn ?? '—'} · DOB {formatDate(c.dateOfBirth)} · {sentenceCase(c.sex)}
                    {c.nameMatch && c.dobMatch ? ' · name and date of birth match' : ''}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        </LoadState>
        <Input
          label="Search all patients"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name"
          fullWidth
        />

        {selected && (
          <>
            <table className="bo-compare">
              <caption className="cc-visually-hidden">Reported identifiers compared with the chosen chart</caption>
              <thead>
                <tr>
                  <th scope="col">Identifier</th>
                  <th scope="col">Reported by {result.performingLab ?? 'the lab'}</th>
                  <th scope="col">Chart</th>
                  <th scope="col">Agreement</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Name</th>
                  <td>{result.reportedName ?? result.patientName}</td>
                  <td>{selected.name}</td>
                  <td>
                    <Agreement same={selected.nameMatch} label="name" />
                  </td>
                </tr>
                <tr>
                  <th scope="row">Date of birth</th>
                  <td>{formatDate(result.reportedDob)}</td>
                  <td>{formatDate(selected.dateOfBirth)}</td>
                  <td>
                    <Agreement same={result.reportedDob ? selected.dobMatch : null} label="date of birth" />
                  </td>
                </tr>
                <tr>
                  <th scope="row">Sex</th>
                  <td>{sentenceCase(result.reportedSex)}</td>
                  <td>{sentenceCase(selected.sex)}</td>
                  <td>
                    <Agreement same={result.reportedSex ? selected.sexMatch : null} label="sex" />
                  </td>
                </tr>
                <tr>
                  <th scope="row">MRN</th>
                  <td className="bo-muted">Not sent by the lab</td>
                  <td>{selected.mrn ?? '—'}</td>
                  <td />
                </tr>
                <tr>
                  <th scope="row">Ordering provider</th>
                  <td>{result.orderingProvider ?? '—'}</td>
                  <td className="bo-muted">—</td>
                  <td />
                </tr>
              </tbody>
            </table>
            {mismatch && (
              <Alert variant="warning" title="Identifiers differ">
                <span className="bo-stack">
                  Filing a result to the wrong chart is a patient-safety event. Call the lab to confirm the patient
                  before overriding.
                  <Checkbox
                    label="I confirmed with the lab that this is the right patient"
                    checked={override}
                    onChange={(e) => setOverride(e.target.checked)}
                  />
                </span>
              </Alert>
            )}
            <LoadState
              what="earlier results"
              loading={historyLoad.loading}
              error={historyLoad.error}
              onRetry={historyLoad.reload}
            >
              {history && history.points.length > 0 ? (
                <BackofficeLineChart
                  title={`${history.testName} on ${selected.name}'s chart, with this result`}
                  subtitle={`Earlier results filed to this chart plus the incoming ${result.resultValue} ${result.resultUnit ?? ''}. Shaded: reference range.`}
                  data={[
                    ...history.points.map((p) => ({ date: p.date, value: p.value })),
                    { date: result.receivedAt ?? '', value: Number(result.resultValue) },
                  ]}
                  xKey="date"
                  xLabel="Date"
                  formatX={formatDate}
                  series={[
                    {
                      key: 'value',
                      label: `${history.testName} (${history.unit ?? result.resultUnit ?? ''})`,
                      color: chartColors.primary,
                    },
                  ]}
                  band={{ low: history.referenceLow, high: history.referenceHigh, label: 'Reference range' }}
                  height={200}
                />
              ) : (
                <p className="bo-muted bo-flush">
                  No earlier {result.testName} results on {selected.name}&apos;s chart.
                </p>
              )}
            </LoadState>
          </>
        )}
      </div>
    </Modal>
  );
}
