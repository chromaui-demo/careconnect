import { Link, Navigate, Outlet, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { CommandPalette, type CommandItem } from '@careconnect/design-system';
import { api } from '@careconnect/api-client';
import { useAuth } from '../context/AuthContext';
import { useHasRole } from '../components/RequireRole';
import { BILLING_VIEW_ROLES } from '../pages/billing/permissions';
import { ADMIN_ROLES, CLINICAL_ROLES, homePathFor } from '../shell/roles';
import { RouteErrorBoundary } from '../shell/RouteErrorBoundary';
import { UserMenu } from '../shell/UserMenu';
import { AppShell } from '../shell/AppShell';
import type { AppSidebarItem, AppSidebarLinkProps } from '../shell/AppSidebar';
import { localDateKey, parseTime } from '../components/frontdesk/format';
import { rememberPatient, usePatientCommands } from '../shell/usePatientCommands';

interface ShellNavItem extends AppSidebarItem {
  /** Route prefixes that mark this item as the current section. */
  match: string[];
  roles?: 'admin' | 'billing' | 'clinical';
}

const NAV_ITEMS: ShellNavItem[] = [
  {
    id: 'tracking-board',
    label: 'Tracking board',
    href: '/visits',
    match: ['/visits', '/visit/', '/encounter/', '/telemed/'],
    roles: 'clinical',
  },
  {
    id: 'patients',
    roles: 'clinical',
    label: 'Patients',
    href: '/patients',
    match: ['/patients', '/patient/'],
  },
  { id: 'tasks', roles: 'clinical', label: 'Tasks', href: '/tasks', match: ['/tasks'] },
  { id: 'fax', roles: 'clinical', label: 'Fax', href: '/fax', match: ['/fax'] },
  {
    id: 'labs-inbox',
    roles: 'clinical',
    label: 'Lab inbox',
    href: '/labs-inbox',
    match: ['/labs', '/radiology'],
  },
  {
    id: 'billing',
    label: 'Billing',
    href: '/billing/claims',
    match: ['/billing'],
    group: 'Back office',
    roles: 'billing',
  },
  { id: 'reports', label: 'Reports', href: '/reports', match: ['/reports'], group: 'Back office' },
  { id: 'admin', label: 'Admin', href: '/admin', match: ['/admin'], roles: 'admin', group: 'Back office' },
];

function renderRouterLink({ href, children, ...props }: AppSidebarLinkProps) {
  return (
    <Link to={href} {...props}>
      {children}
    </Link>
  );
}

const dayKey = (iso?: string) => {
  const date = parseTime(iso);
  return date ? localDateKey(date) : '';
};

interface NavCounts {
  inOffice?: number;
  openTasks?: number;
  labInbox?: number;
}

/**
 * Live counts for the clinical worklists (today's in-office patients, open tasks, unmatched labs) in the sidebar, refreshed when the route changes and once
 * a minute. A count that fails to load is simply left off.
 */
function useNavCounts(enabled: boolean, routeKey: string): NavCounts {
  const [counts, setCounts] = useState<NavCounts>({});
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load = async () => {
      const [appointments, tasks, labs] = await Promise.allSettled([
        api.getAppointments({ status: 'in-office' }),
        api.getTasks(),
        api.backoffice.getLabsInbox('inbox'),
      ]);
      if (cancelled) return;
      setCounts({
        inOffice:
          appointments.status === 'fulfilled'
            ? appointments.value.filter((a) => a.status === 'in-office' && dayKey(a.scheduledTime) === localDateKey())
                .length
            : undefined,
        openTasks:
          tasks.status === 'fulfilled' ? tasks.value.filter((t) => t.status !== 'completed').length : undefined,
        labInbox: labs.status === 'fulfilled' ? labs.value.length : undefined,
      });
    };
    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [enabled, routeKey]);
  return counts;
}

export function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const canViewBilling = useHasRole(BILLING_VIEW_ROLES);
  const canAdmin = useHasRole(ADMIN_ROLES);
  const isClinical = useHasRole(CLINICAL_ROLES);
  // Billing-only users cannot read patients or visits, so they get no patient search.
  const patientSearch = usePatientCommands(paletteOpen && isClinical);

  const counts = useNavCounts(isClinical, location.pathname);

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (item.roles === 'billing') return canViewBilling;
        if (item.roles === 'admin') return canAdmin;
        if (item.roles === 'clinical') return isClinical;
        return true;
      }),
    [canViewBilling, canAdmin, isClinical],
  );

  const sidebarItems = useMemo(
    () =>
      visibleNavItems.map((item): AppSidebarItem => {
        if (item.id === 'tracking-board') return { ...item, count: counts.inOffice, countLabel: 'in office' };
        if (item.id === 'tasks') return { ...item, count: counts.openTasks, countLabel: 'open tasks' };
        if (item.id === 'labs-inbox') return { ...item, count: counts.labInbox, countLabel: 'unmatched results' };
        return item;
      }),
    [visibleNavItems, counts],
  );

  // A clinical page opened by a non-clinical role (an old link, a bookmark) goes to that role's start page.
  const clinicalOnly = NAV_ITEMS.filter((item) => item.roles === 'clinical').flatMap((item) => item.match);
  const blocked = !isClinical && clinicalOnly.some((prefix) => location.pathname.startsWith(prefix));

  const activeNav =
    visibleNavItems.find((item) => item.match.some((prefix) => location.pathname.startsWith(prefix)))?.id ?? '';

  // Remember charts opened from anywhere, so the palette can offer them as recent patients.
  useEffect(() => {
    const match = matchPath('/patient/:id/*', location.pathname) ?? matchPath('/patient/:id', location.pathname);
    if (match?.params.id) rememberPatient(match.params.id);
  }, [location.pathname]);

  const { query: paletteQuery, results: patientResults, isRecent, describe } = patientSearch;
  const commandItems: CommandItem[] = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const patients: CommandItem[] = patientResults.map((p) => ({
      id: `patient-${p.id}`,
      group: isRecent ? 'Recent patients' : 'Patients',
      label: `${p.lastName}, ${p.firstName}`,
      description: describe(p),
      onSelect: () => {
        rememberPatient(p.id);
        navigate(`/patient/${p.id}`);
      },
    }));
    const actions: CommandItem[] = !isClinical
      ? []
      : [
          {
            id: 'new-walk-in',
            label: 'New walk-in',
            group: 'Actions',
            keywords: 'add visit check in',
            onSelect: () => navigate('/visits/add'),
          },
        ];
    const pages: CommandItem[] = visibleNavItems.map((item) => ({
      id: `go-${item.id}`,
      label: item.label,
      group: 'Go to',
      keywords: item.id === 'admin' ? 'administration settings employees' : undefined,
      onSelect: () => navigate(item.href),
    }));
    const commands = [...actions, ...pages].filter(
      (item) => !q || item.label.toLowerCase().includes(q) || item.keywords?.includes(q),
    );
    return [...patients, ...commands];
  }, [paletteQuery, patientResults, isRecent, describe, visibleNavItems, navigate, isClinical]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const emptyMessage = patientSearch.error
    ? 'Patients could not be loaded. Check the connection and try again.'
    : patientSearch.query.trim()
      ? 'No patient or page matches. Search by name, date of birth, MRN or phone.'
      : 'Type a patient name, date of birth, MRN or phone number.';

  return (
    <>
      <AppShell
        items={sidebarItems}
        activeItem={activeNav}
        renderLink={renderRouterLink}
        domain={import.meta.env.DEV ? 'se-tools.net' : undefined}
        onSearch={() => setPaletteOpen(true)}
        userMenu={<UserMenu user={user} onSignOut={logout} />}
        locationKey={location.pathname}
      >
        <RouteErrorBoundary resetKey={location.pathname}>
          {blocked ? <Navigate to={homePathFor(user?.role)} replace /> : <Outlet />}
        </RouteErrorBoundary>
      </AppShell>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={commandItems}
        label="Search patients and pages"
        placeholder="Search patients by name, DOB, MRN or phone…"
        onQueryChange={patientSearch.setQuery}
        shouldFilter={false}
        loading={patientSearch.loading}
        emptyMessage={emptyMessage}
        footer={
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close
          </span>
        }
      />
    </>
  );
}
