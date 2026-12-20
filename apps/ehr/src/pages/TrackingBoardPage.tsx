import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, type Appointment } from '@careconnect/api-client';
import { Button, EmptyState, PageLoading, useToast } from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { TrackingBoardView, TrackingBoardZones, boardOrder, trackingBoardColumns } from '../components/clinical';
import { AddPatientDialog, useFilterOptions } from '../components/Dialogs';
import {
  formatClock,
  formatDay,
  fullName,
  localDateKey,
  parseTime,
  appointmentMatchesSearch,
} from '../components/frontdesk/format';
import { useNow } from '../components/frontdesk/WaitTime';
import { LoadError, errorText } from '../components/frontdesk/LoadError';
import { UndoBar, type UndoNotice } from '../components/frontdesk/UndoBar';
import '../components/frontdesk/frontdesk.css';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'in-office', label: 'In office' },
  { id: 'prebooked', label: 'Prebooked' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
] as const;

const dayOf = (appt: Appointment) => {
  const date = parseTime(appt.scheduledTime);
  return date ? localDateKey(date) : '';
};

export function TrackingBoardPage() {
  const navigate = useNavigate();
  const { push } = useToast();
  const [params, setParams] = useSearchParams();
  const now = useNow();
  const today = localDateKey(new Date(now));

  const dateParam = params.get('date');
  const date = dateParam === 'all' ? '' : (dateParam ?? today);
  const activeTab = params.get('status') ?? 'all';
  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value == null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('all');
  const [provider, setProvider] = useState('all');
  const [visitType, setVisitType] = useState('all');
  const [checkingIn, setCheckingIn] = useState<string[]>([]);
  const [undo, setUndo] = useState<UndoNotice | null>(null);
  const dismissUndo = useCallback(() => setUndo(null), []);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const { locations, providers } = useFilterOptions();

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      setAppointments(await api.getAppointments());
      setLoadError('');
      setRefreshedAt(Date.now());
    } catch (e) {
      setLoadError(errorText(e, 'The visit list could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // Keep the board current for a desk that leaves it open all day.
    const timer = window.setInterval(() => void load(true), 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const visitTypeOptions = useMemo(() => {
    const types = [...new Set(appointments.map((a) => a.visitType).filter(Boolean))].sort();
    return [{ value: 'all', label: 'All visit types' }, ...types.map((t) => ({ value: t, label: t }))];
  }, [appointments]);

  const inScope = useMemo(
    () =>
      appointments.filter((a) => {
        if (date && dayOf(a) !== date) return false;
        if (location !== 'all' && a.location !== location) return false;
        if (provider !== 'all' && a.providerId !== provider) return false;
        if (visitType !== 'all' && a.visitType !== visitType) return false;
        return appointmentMatchesSearch(a, search);
      }),
    [appointments, date, location, provider, visitType, search],
  );

  const rows = useMemo(
    () => inScope.filter((a) => activeTab === 'all' || a.status === activeTab).sort(boardOrder),
    [inScope, activeTab],
  );

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: inScope.length };
    for (const a of inScope) counts[a.status] = (counts[a.status] ?? 0) + 1;
    return counts;
  }, [inScope]);

  // Today at a glance, from every visit today: board filters never hide who is waiting.
  const todaySummary = useMemo(() => {
    const todays = appointments.filter((a) => dayOf(a) === today);
    const waiting = todays.filter((a) => a.status === 'in-office').sort(boardOrder);
    const prebooked = todays.filter((a) => a.status === 'prebooked');
    const completed = todays.filter((a) => a.status === 'completed');
    return { waiting, prebookedCount: prebooked.length, completedCount: completed.length };
  }, [appointments, today]);

  // The same patient the summary names: longest wait among everyone checked in today.
  const nextId = todaySummary.waiting[0]?.id;

  const checkIn = async (appt: Appointment) => {
    const name = fullName(appt.patient) || 'Patient';
    setCheckingIn((ids) => [...ids, appt.id]);
    try {
      const updated = await api.checkIn(appt.id);
      setAppointments((list) => list.map((a) => (a.id === updated.id ? updated : a)));
      setUndo({
        id: `${appt.id}-${Date.now()}`,
        message: `${name} checked in at ${formatClock(updated.checkInTime) || formatClock(new Date().toISOString())}.`,
        onUndo: async () => {
          const restored = await api.undoCheckIn(appt.id);
          setAppointments((list) => list.map((a) => (a.id === restored.id ? restored : a)));
          push(`Check-in undone. ${name} is prebooked again.`, 'info');
        },
      });
    } catch (e) {
      push(`${name} was not checked in. ${errorText(e, 'Try again.')}`, 'error');
    } finally {
      setCheckingIn((ids) => ids.filter((id) => id !== appt.id));
    }
  };

  const columns = trackingBoardColumns({
    now,
    nextId,
    showDay: !date,
    checkingIn,
    onCheckIn: (a) => void checkIn(a),
    onStartEncounter: (a) => navigate(`/encounter/${a.id}`),
    onJoinVideo: (a) => navigate(`/telemed/${a.id}/waiting`),
  });

  const longest = todaySummary.waiting[0];
  const summary = (
    <div className="cc-board__summary" aria-live="polite">
      <TrackingBoardZones
        waiting={todaySummary.waiting}
        prebookedCount={todaySummary.prebookedCount}
        completedCount={todaySummary.completedCount}
        now={now}
      />
      {longest && (
        <p className="cc-visually-hidden">
          Next: <Link to={`/visit/${longest.id}`}>{fullName(longest.patient)}</Link>
        </p>
      )}
      {loadError && refreshedAt && (
        <p className="cc-board__stale" role="status">
          Couldn’t refresh. Showing the board as of {formatClock(new Date(refreshedAt).toISOString())}.{' '}
          <button type="button" className="cc-frontdesk__link-button" onClick={() => void load()}>
            Try again
          </button>
        </p>
      )}
    </div>
  );

  const dayName = date
    ? date === today
      ? 'today'
      : `on ${formatDay(`${date}T12:00:00`, { year: 'numeric' })}`
    : 'for any date';
  const filtersActive = search || location !== 'all' || provider !== 'all' || visitType !== 'all';
  const clearFilters = () => {
    setSearch('');
    setLocation('all');
    setProvider('all');
    setVisitType('all');
    setParam('status', null);
  };

  let status: ReactNode = null;
  if (loading && !refreshedAt) status = <PageLoading label="Loading visits…" />;
  else if (loadError && !refreshedAt)
    status = <LoadError title="Visits could not be loaded" message={loadError} onRetry={() => void load()} />;
  else if (rows.length === 0)
    status = (
      <EmptyState
        title={filtersActive || activeTab !== 'all' ? 'No visits match these filters' : `No visits ${dayName}`}
        description={
          filtersActive || activeTab !== 'all'
            ? 'Clear the filters to see every visit for this day.'
            : 'Register a walk-in, or choose another date.'
        }
        action={
          filtersActive || activeTab !== 'all' ? (
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : date ? (
            <Button variant="secondary" onClick={() => setParam('date', 'all')}>
              Show all dates
            </Button>
          ) : undefined
        }
      />
    );

  return (
    <PageContainer
      title="Tracking board"
      subtitle={[
        location !== 'all'
          ? (locations.find((l) => l.value === location)?.label ?? '')
          : date
            ? formatDay(`${date}T12:00:00`, { weekday: 'long', month: 'long', year: 'numeric' })
            : 'All dates',
        `${todaySummary.waiting.length} in office, ${todaySummary.prebookedCount} still to arrive`,
      ]
        .filter(Boolean)
        .join(' · ')}
      actions={
        <div className="cc-frontdesk__header-actions">
          <Button variant="secondary" onClick={() => setShowAddPatient(true)}>
            Add patient
          </Button>
          <Button variant="primary" onClick={() => navigate('/visits/add')}>
            New walk-in
          </Button>
        </div>
      }
    >
      <TrackingBoardView
        summary={summary}
        filters={{
          date,
          onDateChange: (value) => setParam('date', value === today ? null : value || 'all'),
          today,
          location,
          onLocationChange: setLocation,
          locationOptions: locations,
          provider,
          onProviderChange: setProvider,
          providerOptions: providers,
          visitType,
          onVisitTypeChange: setVisitType,
          visitTypeOptions,
          search,
          onSearchChange: setSearch,
          activeTab,
          onTabChange: (tab) => setParam('status', tab === 'all' ? null : tab),
          statusTabs: STATUS_TABS.map((t) => ({ ...t, count: tabCounts[t.id] ?? 0 })),
          note: 'In-office patients first, longest wait first; then by scheduled time.',
        }}
        gridColumns={columns}
        gridRows={rows}
        getRowHref={(a) => `/visit/${a.id}`}
        renderRowLink={({ href, ...props }) => <Link to={href} {...props} />}
        status={status}
      />
      <UndoBar notice={undo} onDone={dismissUndo} />
      <AddPatientDialog
        open={showAddPatient}
        onClose={() => setShowAddPatient(false)}
        onCreated={(id) => navigate(`/patient/${id}`)}
      />
    </PageContainer>
  );
}
