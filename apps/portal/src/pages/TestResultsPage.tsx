import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type PortalLabResult } from '@careconnect/api-client';
import { PageContainer } from '@careconnect/design-system';
import { LoadError } from '../components/LoadError';
import { ResultsOverview, type ResultNote } from '../components/ResultsOverview';
import { plainName } from '../lib/clinicians';
import { errorMessage } from '../lib/errors';

const samePerson = (a: string, b: string) => plainName(a).toLowerCase() === plainName(b).toLowerCase();

/**
 * The ordering clinician's note on a result: their newest message, in the newest conversation with
 * them since the result came back. Missing messages never block the results themselves.
 */
async function noteFor(result: PortalLabResult): Promise<ResultNote | null> {
  const threads = await api.portal.getMessages();
  const since = Date.parse(result.resultedAt ?? result.orderedAt);
  const thread = threads
    .filter((t) => samePerson(t.providerName, result.providerName) && Date.parse(t.updatedAt) >= since)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
  if (!thread) return null;
  // Peek: quoting the note here must not mark the conversation read.
  const detail = await api.portal.getMessageThread(thread.id, { peek: true });
  const last = detail.messages
    .filter((m) => m.senderRole !== 'patient' && Date.parse(m.createdAt) >= since)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  return last ? { providerName: thread.providerName, body: last.body, at: last.createdAt, threadId: thread.id } : null;
}

export function TestResultsPage() {
  const navigate = useNavigate();
  const [results, setResults] = useState<PortalLabResult[]>([]);
  const [note, setNote] = useState<ResultNote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let current = true;
    setError(null);
    setLoading(true);
    api.portal
      .getLabResults({ includePending: true })
      .then(async (list) => {
        const newest = list
          .filter((r) => r.resultedAt)
          .sort((a, b) => Date.parse(b.resultedAt!) - Date.parse(a.resultedAt!))[0];
        const n = newest ? await noteFor(newest).catch(() => null) : null;
        if (!current) return;
        setResults(list);
        setNote(n);
      })
      .catch((e) => current && setError(errorMessage(e)))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, []);

  useEffect(load, [load]);

  return (
    // The overview carries the page's headline, so there is no separate page header here.
    <PageContainer as="div">
      {error ? (
        <div className="cc-stack cc-stack--lg">
          <h1 className="portal-sr-only">Test results</h1>
          <LoadError what="your results" message={error} onRetry={load} />
        </div>
      ) : (
        <ResultsOverview
          results={results}
          note={note}
          loading={loading}
          onViewResult={(orderId) => navigate(`/results/${encodeURIComponent(orderId)}`)}
          onMessage={({ threadId, testName }) =>
            navigate(
              threadId
                ? `/messages/${encodeURIComponent(threadId)}`
                : `/messages/new?subject=${encodeURIComponent(`Question about my ${testName.toLowerCase()} results`)}`,
            )
          }
        />
      )}
    </PageContainer>
  );
}
