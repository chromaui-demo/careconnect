import { useEffect, useId, useRef, useState } from 'react';
import { Avatar, Switch } from '@careconnect/design-system';
import type { AuthUser } from '@careconnect/api-client';
import { useTheme } from './theme';

const ROLE_LABELS: Record<string, string> = {
  CustomerSupport: 'Customer support',
};

/** Account button at the end of the utility row: who is signed in, theme preference and sign out. */
export function UserMenu({ user, onSignOut }: { user: AuthUser | null; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { theme, choose } = useTheme();
  const name = user ? `${user.firstName} ${user.lastName}` : 'Signed in';

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div className="ehr-user-menu">
      <button
        ref={buttonRef}
        type="button"
        className="ehr-user-menu__button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <Avatar name={name} size="sm" decorative />
        <span className="cc-visually-hidden">{name}, account menu</span>
        <svg className="ehr-user-menu__chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div ref={panelRef} id={panelId} className="ehr-user-menu__panel">
          <div className="ehr-user-menu__identity">
            <p className="ehr-user-menu__identity-name">{name}</p>
            {user && (
              <p className="ehr-user-menu__identity-meta">
                {ROLE_LABELS[user.role] ?? user.role} · {user.email}
              </p>
            )}
          </div>
          <Switch
            id={`${panelId}-theme`}
            label="Dark theme"
            className="ehr-user-menu__switch"
            checked={theme === 'dark'}
            onChange={(e) => choose(e.target.checked ? 'dark' : 'light')}
          />
          <button
            type="button"
            className="ehr-user-menu__item"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
