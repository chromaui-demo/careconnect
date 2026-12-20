import type { ReactNode } from 'react';
import { CareConnectLogo, Navbar, type NavItem, type NavbarLinkProps } from '@careconnect/design-system';
import { PersonAvatar } from '../components/PersonAvatar';
import { PortalIcon } from '../components/PortalIcon';
import '../styles/shared.css';
import './PortalLayout.css';

/** The patient's sections, in the order a patient reaches for them. */
export const PORTAL_NAV: NavItem[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'visits', label: 'Visits', href: '/visits' },
  { id: 'messages', label: 'Messages', href: '/messages' },
  { id: 'results', label: 'Results', href: '/results' },
  { id: 'medications', label: 'Medications', href: '/medications' },
  { id: 'bills', label: 'Billing', href: '/bills' },
];

/** Which section a path belongs to, for the current pill in the header. */
export function navItemForPath(pathname: string): string {
  if (pathname === '/' || pathname === '') return 'home';
  const first = pathname.split('/')[1];
  if (first === 'book' || first === 'walk-in' || first === 'my-patients' || first === 'visits') return 'visits';
  return PORTAL_NAV.find((item) => item.href === `/${first}`)?.id ?? 'home';
}

export interface PortalShellProps {
  user?: { firstName: string; lastName: string } | null;
  /** Unread secure messages, shown on the Messages item. */
  unread?: number;
  activeItem: string;
  /** Render nav links with the app router. Stories leave it out and get plain links. */
  renderLink?: (props: NavbarLinkProps) => ReactNode;
  onSignOut?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  /** Shows the demo environment label. */
  showDemoChrome?: boolean;
  /** Copyright year. Stories pin it; the app reads the clock. */
  year?: number;
  children: ReactNode;
}

function defaultLink({ href, children, ...props }: NavbarLinkProps) {
  return (
    <a href={href} {...props}>
      {children}
    </a>
  );
}

/**
 * The signed-in frame: a light header (logo, the sections as a pill group, the patient's own
 * controls), one content column on the sage ground, and a quiet footer with the emergency line.
 */
export function PortalShell({
  user,
  unread = 0,
  activeItem,
  renderLink = defaultLink,
  onSignOut,
  theme,
  onToggleTheme,
  showDemoChrome = false,
  year = new Date().getFullYear(),
  children,
}: PortalShellProps) {
  const link = (props: NavbarLinkProps) =>
    renderLink({
      ...props,
      children:
        props.href === '/messages' && unread > 0 ? (
          <>
            {props.children}
            <span className="portal-nav__count">
              {unread}
              <span className="portal-sr-only"> unread</span>
            </span>
          </>
        ) : (
          props.children
        ),
    });

  return (
    <div className="portal-layout">
      <a className="portal-skip" href="#portal-main">
        Skip to content
      </a>
      <Navbar
        logo={<CareConnectLogo />}
        items={PORTAL_NAV}
        activeItem={activeItem}
        renderLink={link}
        navLabel="Patient portal"
        userMenu={
          <div className="portal-account">
            {onToggleTheme && (
              <button
                type="button"
                className="portal-header-button portal-header-button--icon"
                aria-label="Dark theme"
                aria-pressed={theme === 'dark'}
                onClick={onToggleTheme}
              >
                <PortalIcon name={theme === 'dark' ? 'moon' : 'sun'} className="portal-header-button__icon" />
              </button>
            )}
            {user && (
              <>
                <span className="portal-account__who">
                  <PersonAvatar name={`${user.firstName} ${user.lastName}`} />
                  <span className="portal-account__name">
                    {user.firstName} {user.lastName}
                  </span>
                </span>
                <button type="button" className="portal-header-button portal-header-button--quiet" onClick={onSignOut}>
                  <PortalIcon
                    name="signOut"
                    className="portal-header-button__icon portal-header-button__icon--narrow"
                  />
                  <span className="portal-header-button__label">Sign out</span>
                </button>
              </>
            )}
          </div>
        }
      />
      <main className="portal-main" id="portal-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="portal-footer">
        <div className="portal-footer__inner">
          <p className="portal-footer__emergency">
            <span className="portal-footer__dot" aria-hidden />
            In an emergency, call 911.
          </p>
          <p className="portal-footer__meta">
            &copy; {year} CareConnect
            {showDemoChrome && ' · se-tools.net · Demo environment'}
          </p>
        </div>
      </footer>
    </div>
  );
}
