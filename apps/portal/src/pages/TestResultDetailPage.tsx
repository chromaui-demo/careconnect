import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type PortalLabResultDetail } from '@careconnect/api-client';
import {
  Alert,
  Badge,
  Button,
  Card,
  PageLoading,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@careconnect/design-system';
import { PortalPage } from '../components/PortalPage';
import { shortDate } from '../lib/format';

export function TestResultDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<PortalLabResultDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return;
    api.portal
      .getLabResult(orderId)
      .then(setDetail)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load result'))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <PageLoading label="Loading result…" />;
  if (!detail) {
    return (
      <PortalPage breadcrumbs={[{ label: 'Test results', href: '/results' }, { label: 'Result' }]} title="Test result">
        <Alert variant="error">{error || 'We couldn’t find this result.'}</Alert>
        <Button variant="ghost" onClick={() => navigate('/results')}>
          Back to results
        </Button>
      </PortalPage>
    );
  }

  const hasAbnormal = detail.results.some((r) => r.abnormal);

  return (
    <PortalPage
      breadcrumbs={[{ label: 'Test results', href: '/results' }, { label: detail.testName }]}
      title={detail.testName}
      subtitle={`Ordered ${shortDate(detail.orderedAt)} · ${detail.providerName}`}
    >
      {hasAbnormal && (
        <Alert variant="warning">
          One or more values are outside the normal range. Your provider may contact you to discuss next steps.
        </Alert>
      )}
      <Card padding="none">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>Value</TableHeader>
              <TableHeader>Unit</TableHeader>
              <TableHeader>Reference</TableHeader>
              <TableHeader>Flag</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {detail.results.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{r.resultValue ?? '—'}</TableCell>
                <TableCell>{r.resultUnit ?? '—'}</TableCell>
                <TableCell>{r.referenceRange ?? '—'}</TableCell>
                <TableCell>
                  {r.abnormal ? <Badge variant="error">Abnormal</Badge> : <Badge variant="success">Normal</Badge>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {detail.results[0]?.resultedAt && (
        <p className="portal-muted">
          Resulted on{' '}
          {new Date(detail.results[0].resultedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
      )}
      <Button variant="ghost" onClick={() => navigate('/results')}>
        Back to all results
      </Button>
    </PortalPage>
  );
}
