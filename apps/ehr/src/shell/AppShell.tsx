import { useEffect, useId, useState, type ReactNode } from 'react';
import { AppSidebar, type AppSidebarItem, type AppSidebarLinkProps } from './AppSidebar';
import { LiveClock, type ClockInput } from './LiveClock';
import { SearchButton } from './SearchButton';
import './ehr-shell.css';

/** The EHR's navigation as staff with every role see it; used by stories. */
export const APP_SHELL_ITEMS: AppSidebarItem[] = [
  { id: 'tracking-board', label: 'Tracking board', href: '#', count: 3, countLabel: 'in office' },
  { id: 'patients', label: 'Patients', href: '#' },
  { id: 'tasks', label: 'Tasks', href: '#', count: 4, countLabel: 'open tasks' },
  { id: 'fax', label: 'Fax', href: '#' },
  { id: 'labs-inbox', label: 'Lab inbox', href: '#', count: 5, countLabel: 'unmatched results' },
  { id: 'billing', label: 'Billing', href: '#', group: 'Back office' },
  { id: 'reports', label: 'Reports', href: '#', group: 'Back office' },
  { id: 'admin', label: 'Admin', href: '#', group: 'Back office' },
];

export interface AppShellProps {
  items: AppSidebarItem[];
  activeItem?: string;
  renderLink?: (props: AppSidebarLinkProps) => ReactNode;
  domain?: string;
  /** Freeze the header clock (stories, visual tests). Omit to follow the real time. */
  now?: ClockInput;
  onSearch: () => void;
  /** The signed-in user's menu, at the right of the utility row. */
  userMenu?: ReactNode;
  /** Closes the small-screen drawer whenever this changes, e.g. the route. */
  locationKey?: string;
  children: ReactNode;
}

function MenuGlyph({ open }: { open: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden
    >
      {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

/**
 * EHR application frame: a light sidebar on the page ground, and a content column whose utility row
 * carries patient search, the clinic clock and the account menu. Under 1100px the sidebar becomes a
 * drawer opened from the menu button.
 */
export function AppShell({
  items,
  activeItem,
  renderLink,
  domain,
  now,
  onSearch,
  userMenu,
  locationKey,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const sidebarId = useId();

  useEffect(() => setDrawerOpen(false), [locationKey]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <div className={drawerOpen ? 'ehr-shell ehr-shell--drawer-open' : 'ehr-shell'}>
      <a className="ehr-skip-link" href="#main-content">
        Skip to main content
      </a>
      <AppSidebar
        id={sidebarId}
        items={items}
        activeItem={activeItem}
        renderLink={renderLink}
        domain={domain}
        onNavigate={() => setDrawerOpen(false)}
      />
      <button
        type="button"
        className="ehr-shell__scrim"
        tabIndex={-1}
        aria-hidden
        onClick={() => setDrawerOpen(false)}
      />
      <div className="ehr-shell__content">
        <div className="ehr-topbar">
          <button
            type="button"
            className="ehr-topbar__menu"
            aria-expanded={drawerOpen}
            aria-controls={sidebarId}
            aria-label={drawerOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            <MenuGlyph open={drawerOpen} />
          </button>
          <SearchButton onClick={onSearch} />
          <div className="ehr-topbar__end">
            <LiveClock now={now} />
            {userMenu}
          </div>
        </div>
        <div id="main-content" className="ehr-main" tabIndex={-1}>
          {children}
        </div>
      </div>
    </div>
  );
}
