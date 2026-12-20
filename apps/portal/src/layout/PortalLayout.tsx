import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { api } from '@careconnect/api-client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../lib/theme';
import { PortalShell, navItemForPath } from './PortalShell';

/** Environment labels are for local development; production builds leave them out. */
const SHOW_DEMO_CHROME = import.meta.env.DEV;

export function PortalLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { theme, toggle } = useTheme();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    api.portal
      .getMessagesUnreadCount()
      .then((r) => setUnread(r.count))
      .catch(() => setUnread(0));
  }, [pathname]);

  return (
    <PortalShell
      user={user}
      unread={unread}
      activeItem={navItemForPath(pathname)}
      renderLink={({ href, children, ...props }) => (
        <Link to={href} {...props}>
          {children}
        </Link>
      )}
      onSignOut={logout}
      theme={theme}
      onToggleTheme={toggle}
      showDemoChrome={SHOW_DEMO_CHROME}
    >
      <Outlet />
    </PortalShell>
  );
}
