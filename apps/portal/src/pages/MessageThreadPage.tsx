import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type MessageThreadDetail } from '@careconnect/api-client';
import { Button, PageLoading, Textarea, useToast } from '@careconnect/design-system';
import { PortalPage } from '../components/PortalPage';
import { LoadError } from '../components/LoadError';
import { MessageThread } from '../components/MessageThread';
import { errorMessage } from '../lib/errors';

export function MessageThreadPage() {
  const { threadId } = useParams<{ threadId: string }>();
  const navigate = useNavigate();
  const { push: toast } = useToast();
  const [thread, setThread] = useState<MessageThreadDetail | null>(null);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!threadId) return;
    setLoading(true);
    setLoadError(null);
    api.portal
      .getMessageThread(threadId)
      .then(setThread)
      .catch((e) => setLoadError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [threadId]);

  useEffect(() => {
    load();
  }, [load]);

  const sendReply = async () => {
    if (!threadId || !reply.trim()) return;
    setSending(true);
    try {
      await api.portal.replyToThread(threadId, reply.trim());
      setReply('');
      setLoading(true);
      load();
      toast('Reply sent', 'success');
    } catch (e) {
      toast(errorMessage(e, 'Your reply wasn’t sent. It’s still in the box; try again.'), 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading && !thread) return <PageLoading label="Loading conversation…" />;
  if (loadError && !thread) return <LoadError what="this conversation" message={loadError} onRetry={load} />;

  return (
    <PortalPage
      breadcrumbs={[{ label: 'Messages', href: '/messages' }, { label: thread?.subject ?? 'Conversation' }]}
      title={thread?.subject ?? 'Message'}
      subtitle={thread ? `With ${thread.providerName}` : undefined}
    >
      {thread && <MessageThread providerName={thread.providerName} messages={thread.messages} />}
      <div className="portal-form portal-reply">
        <Textarea label="Reply" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} fullWidth />
        <div className="portal-actions">
          <Button variant="ghost" onClick={() => navigate('/messages')}>
            Back to inbox
          </Button>
          <Button variant="primary" loading={sending} disabled={!reply.trim()} onClick={sendReply}>
            Send reply
          </Button>
        </div>
      </div>
    </PortalPage>
  );
}
