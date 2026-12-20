import { useCallback, useEffect, useState } from 'react';
import { api, type AuditLogDetail } from '@careconnect/api-client';
import { EmptyState, PageLoading } from '@careconnect/design-system';
import { Timeline } from '../components/Timeline';
import { PatientChartLayout } from '../components/frontdesk/PatientChartLayout';
import { LoadError, errorText } from '../components/frontdesk/LoadError';
import { formatDayTime, parseTime } from '../components/frontdesk/format';

/** "appointment.check_in" → "Appointment check in" */
function actionLabel(action: string) {
  const text = action.replace(/[._-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function ActionLog({ patientId }: { patientId: string }) {
  const [logs, setLogs] = useState<AuditLogDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLogs(await api.getAuditLogs(patientId));
    } catch (e) {
      setError(errorText(e, 'The action log could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <PageLoading label="Loading action log…" />;
  if (error) return <LoadError title="Action log unavailable" message={error} onRetry={() => void load()} />;
  if (logs.length === 0)
    return (
      <EmptyState headingLevel={2} title="No activity yet" description="Actions on this chart will appear here." />
    );

  return (
    <section aria-labelledby="action-log">
      <h2 id="action-log" className="cc-frontdesk__section-title">
        Recent actions
      </h2>
      <Timeline
        events={logs.map((l) => ({
          id: l.id,
          time: formatDayTime(l.createdAt),
          dateTime: parseTime(l.createdAt)?.toISOString(),
          title: actionLabel(l.action),
          description: l.resourceType
            ? `${actionLabel(l.resourceType)}${l.resourceId ? ` · ${l.resourceId.slice(0, 8)}` : ''}`
            : undefined,
          variant: 'system' as const,
        }))}
      />
    </section>
  );
}

export function PatientActionLogsPage() {
  return (
    <PatientChartLayout section="logs">{({ patient }) => <ActionLog patientId={patient.id} />}</PatientChartLayout>
  );
}
