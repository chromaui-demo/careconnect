import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type Task } from '@careconnect/api-client';
import { FollowUpQueue, type FollowUpItem } from '../components/FollowUpQueue';
import { Button, useToast } from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { AddTaskDialog } from '../components/Dialogs';
import { useAuth } from '../context/AuthContext';

/**
 * Where a task's work happens. Tasks store no link of their own, so the target
 * comes from the linked patient and the kind of task; null hides the action.
 */
function taskTarget(item: FollowUpItem): { href: string; label: string } | null {
  const title = item.title.toLowerCase();
  if (title.includes('unsigned encounter'))
    return item.patientId
      ? { href: `/patient/${item.patientId}`, label: 'Open chart' }
      : { href: '/visits?status=in-office&date=all', label: 'Open unsigned visits' };
  if (title.includes('insurance') || title.includes('eligibility'))
    return item.patientId
      ? { href: `/billing/patients/${item.patientId}`, label: 'Open coverage' }
      : { href: '/billing/patients', label: 'Open billing patients' };
  if (/\bera\b/.test(title)) return { href: '/billing/eras', label: 'Open ERAs' };
  if (title.includes('inbox') || /\blabs?\b/.test(title)) return { href: '/labs-inbox', label: 'Open lab inbox' };
  if (item.patientId) return { href: `/patient/${item.patientId}`, label: 'Open chart' };
  return null;
}

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const { push } = useToast();
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTasks(await api.getTasks());
    } catch {
      setError('Could not load the latest tasks.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const complete = async (id: string) => {
    await api.updateTask(id, { status: 'completed' });
    await load();
    push('Task marked complete.', 'success');
  };
  return (
    <PageContainer
      title="Tasks"
      actions={
        <Button variant="primary" onClick={() => setShowNew(true)}>
          New task
        </Button>
      }
    >
      <FollowUpQueue
        key={user?.id}
        items={tasks}
        currentUserId={user?.id ?? ''}
        initialView={user?.role === 'Clinician' || user?.role === 'Provider' ? 'mine' : 'team'}
        today={new Date().toLocaleDateString('en-CA')}
        loading={loading}
        loadError={error}
        onRetry={load}
        onComplete={complete}
        getTarget={taskTarget}
        renderLink={({ href, ...props }) => <Link to={href} {...props} />}
      />
      <AddTaskDialog
        open={showNew}
        onClose={() => setShowNew(false)}
        onCreated={() => {
          push('Task created.', 'success');
          void load();
        }}
      />
    </PageContainer>
  );
}
