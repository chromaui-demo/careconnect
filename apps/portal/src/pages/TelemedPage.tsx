import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '@careconnect/api-client';
import { Alert, Button, Card, CardContent } from '@careconnect/design-system';
import { PortalPage } from '../components/PortalPage';
import { errorMessage } from '../lib/errors';

const STATUS_TEXT: Record<string, string> = {
  waiting: 'Your provider will join shortly.',
  'patient-ready': 'You’re checked in. Your provider will join shortly.',
  'in-call': 'Your provider is ready. Join the video.',
  ended: 'This visit has ended.',
};

export function TelemedWaitingPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<{ status: string; roomId?: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    const poll = () =>
      api
        .getTelemedSession(id)
        .then((s) => {
          setSession(s);
          setError('');
        })
        .catch((e) => setError(errorMessage(e, 'We couldn’t check the waiting room.')));
    poll();
    const t = setInterval(poll, 3000);
    return () => clearInterval(t);
  }, [id]);

  return (
    <PortalPage
      breadcrumbs={[
        { label: 'My visits', href: '/visits' },
        { label: 'Visit', href: `/visits/${id}` },
        { label: 'Waiting room' },
      ]}
      title="Virtual waiting room"
      subtitle="Keep this page open. It updates on its own."
    >
      {error && <Alert variant="warning">{error} We’ll keep trying.</Alert>}
      <Card padding="lg">
        <CardContent>
          <p className="portal-waiting__status" role="status">
            {session ? (STATUS_TEXT[session.status] ?? `Status: ${session.status}`) : 'Checking the waiting room…'}
          </p>
          <div className="portal-actions portal-actions--center">
            <Button variant="ghost" onClick={() => navigate(`/visits/${id}`)}>
              Leave waiting room
            </Button>
            <Button variant="primary" onClick={() => navigate(`/visits/${id}/telemed/video`)}>
              Join video
            </Button>
          </div>
        </CardContent>
      </Card>
    </PortalPage>
  );
}

export { TelemedVideoPage } from './TelemedVideoPage';
