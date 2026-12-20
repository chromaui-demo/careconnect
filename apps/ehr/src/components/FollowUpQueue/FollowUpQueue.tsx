import { useId, useState, type ReactNode } from 'react';
import { Alert } from '@careconnect/design-system';
import { Badge } from '@careconnect/design-system';
import { Button } from '@careconnect/design-system';
import { DataGrid, type DataGridColumn } from '@careconnect/design-system';
import { RadioGroup } from '@careconnect/design-system';
import './FollowUpQueue.css';

export interface FollowUpItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  assigneeId?: string;
  assigneeName?: string;
  patientId?: string;
  patientName?: string;
  dueDate?: string;
}

export interface FollowUpQueueProps {
  /** Existing tasks, including completed work which the queue filters out. */
  items: FollowUpItem[];
  /** Local calendar date, YYYY-MM-DD; fixed in stories. */
  today: string;
  /** Signed-in staff identity; ownership compares IDs rather than names. */
  currentUserId: string;
  /** Clinicians start with their work; coordinators start with the team. */
  initialView?: 'team' | 'mine';
  loading?: boolean;
  loadError?: string;
  onRetry?: () => void;
  onComplete: (id: string) => Promise<void>;
  /** Fallback when `getTarget` is not given: tasks linked to a patient get an "Open patient" button. */
  onOpenPatient?: (patientId: string) => void;
  /** Where a task's work happens, e.g. the encounter to sign. Tasks without a target show no open action. */
  getTarget?: (item: FollowUpItem) => { href: string; label: string } | null;
  /** Renders target links with the app router. Defaults to `<a>`. */
  renderLink?: (props: { href: string; className: string; children: ReactNode }) => ReactNode;
}

/** Tasks ordered by due date, with explicit ownership, a link to where the work happens, and retryable actions. */
export function FollowUpQueue({
  items,
  today,
  currentUserId,
  initialView = 'team',
  loading = false,
  loadError,
  onRetry,
  onComplete,
  onOpenPatient,
  getTarget,
  renderLink,
}: FollowUpQueueProps) {
  const name = useId();
  const [view, setView] = useState<string>(initialView);
  const [pending, setPending] = useState<string[]>([]);
  const [failure, setFailure] = useState<{ id: string; title: string } | null>(null);
  const open = items.filter((item) => item.status !== 'completed');
  const overdue = (item: FollowUpItem) => !!item.dueDate && item.dueDate.slice(0, 10) < today;
  const rows = open
    .filter((item) => (view === 'mine' ? item.assigneeId === currentUserId : view === 'overdue' ? overdue(item) : true))
    .sort(
      (a, b) =>
        Number(overdue(b)) - Number(overdue(a)) ||
        Number(b.priority === 'high') - Number(a.priority === 'high') ||
        (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
    );
  const summaryItems = view === 'mine' ? rows : open;

  const complete = async (item: FollowUpItem) => {
    setPending((ids) => [...ids, item.id]);
    setFailure(null);
    try {
      await onComplete(item.id);
    } catch {
      setFailure({ id: item.id, title: item.title });
    } finally {
      setPending((ids) => ids.filter((id) => id !== item.id));
    }
  };
  const columns: DataGridColumn<FollowUpItem>[] = [
    {
      id: 'patient',
      header: 'Task',
      accessor: (item) => (
        <div className="cc-follow-up-queue__patient">
          <strong>{item.title}</strong>
          <span>{item.patientName ?? 'No patient linked'}</span>
        </div>
      ),
      sortValue: (item) => item.title.toLowerCase(),
    },
    {
      id: 'due',
      header: 'Due',
      accessor: (item) => (
        <div className="cc-follow-up-queue__due">
          <span>{item.dueDate?.slice(0, 10) ?? 'No due date'}</span>
          {overdue(item) && <Badge variant="error">Overdue</Badge>}
        </div>
      ),
      sortValue: (item) => item.dueDate ?? '9999',
    },
    { id: 'owner', header: 'Owner', accessor: (item) => item.assigneeName ?? 'Unassigned' },
    {
      id: 'priority',
      header: 'Priority',
      accessor: (item) => (
        <Badge variant={item.priority === 'high' ? 'error' : 'info'}>
          {item.priority === 'high' ? 'High priority' : 'Routine'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      hideHeader: true,
      accessor: (item) => {
        const target = getTarget ? getTarget(item) : null;
        const linkProps = target && {
          href: target.href,
          className: 'cc-follow-up-queue__open',
          children: (
            <>
              {target.label}
              <span className="cc-visually-hidden">: {item.title}</span>
            </>
          ),
        };
        return (
          <div className="cc-follow-up-queue__actions">
            {linkProps &&
              (renderLink ? (
                renderLink(linkProps)
              ) : (
                <a href={linkProps.href} className={linkProps.className}>
                  {linkProps.children}
                </a>
              ))}
            {!getTarget && item.patientId && onOpenPatient && (
              <Button size="sm" variant="ghost" onClick={() => onOpenPatient(item.patientId!)}>
                Open patient
              </Button>
            )}
            <Button size="sm" variant="secondary" loading={pending.includes(item.id)} onClick={() => complete(item)}>
              Complete task
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <section className="cc-follow-up-queue" aria-label="Task queue">
      <header className="cc-follow-up-queue__header">
        <div>
          <h2>{view === 'mine' ? 'My tasks' : 'Team tasks'}</h2>
          <p>See what is due and who owns the next step.</p>
        </div>
        <p className="cc-follow-up-queue__summary">
          {summaryItems.filter(overdue).length} overdue · {summaryItems.filter((item) => !item.assigneeId).length}{' '}
          unassigned
        </p>
      </header>
      <RadioGroup
        name={name}
        label="Show tasks"
        layout="horizontal"
        value={view}
        onChange={(event) => setView(event.target.value)}
        options={[
          { value: 'team', label: 'Team' },
          { value: 'mine', label: 'Mine' },
          { value: 'overdue', label: 'Overdue' },
        ]}
      />
      {loadError && (
        <Alert
          variant="error"
          title="The queue could not refresh"
          action={
            onRetry ? (
              <Button size="sm" variant="secondary" onClick={onRetry}>
                Retry loading
              </Button>
            ) : undefined
          }
        >
          {loadError} Previously loaded work stays visible.
        </Alert>
      )}
      {failure && (
        <Alert
          variant="error"
          title="Task was not completed"
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const item = items.find((item) => item.id === failure.id);
                if (item) void complete(item);
              }}
            >
              Retry completion
            </Button>
          }
        >
          {failure.title} is still open. Check the connection and retry.
        </Alert>
      )}
      {loading && items.length === 0 ? (
        <p role="status">Loading tasks…</p>
      ) : loadError && items.length === 0 ? (
        <p role="status">Tasks are unavailable until the queue refreshes.</p>
      ) : (
        <DataGrid
          rows={rows}
          rowKey={(item) => item.id}
          columns={columns}
          emptyMessage={view === 'mine' ? 'No open tasks assigned to you.' : 'No open tasks in this view.'}
          searchPlaceholder="Search tasks…"
          searchLabel="Search tasks"
          countLabel={['task', 'tasks']}
          searchFilter={(item, query) =>
            `${item.patientName ?? ''} ${item.title} ${item.assigneeName ?? ''}`.toLowerCase().includes(query)
          }
        />
      )}
    </section>
  );
}
