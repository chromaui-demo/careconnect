import clsx from 'clsx';
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { CareArea } from '../AreaSign';
import './Navbar.css';

export interface NavItem {
  id: string;
  label: string;
  /** Destination URL. Items with an `href` render as real links (open in new tab, copy link). */
  href?: string;
  /** Area of care the item belongs to: shows that area's colour key beside the label. */
  area?: CareArea;
}

export interface NavbarLinkProps {
  href: string;
  className: string;
  'aria-current'?: 'page';
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  children: ReactNode;
}

export interface NavbarProps {
  logo: ReactNode;
  items: NavItem[];
  activeItem: string;
  /** Called when an item is chosen. For items with `href` it runs on plain left-clicks only. */
  onNavigate?: (id: string) => void;
  /**
   * Render item links with the app router, e.g. `({ href, ...p }) => <Link to={href} {...p} />`.
   * Defaults to `<a href>`, which hands plain left-clicks to `onNavigate` when it is set.
   */
  renderLink?: (props: NavbarLinkProps) => ReactNode;
  userMenu?: ReactNode;
  domain?: string;
  /** Accessible name of the navigation landmark. Must be unique on the page. */
  navLabel?: string;
  /** Visible label of the menu button shown on narrow screens. */
  menuLabel?: string;
}

function isPlainLeftClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function Navbar({
  logo,
  items,
  activeItem,
  onNavigate,
  renderLink,
  userMenu,
  domain,
  navLabel = 'Main navigation',
  menuLabel = 'Menu',
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [activeItem]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!navRef.current?.contains(target) && !menuButtonRef.current?.contains(target)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [menuOpen]);

  const renderItem = (item: NavItem) => {
    const active = activeItem === item.id;
    const label = (
      <>
        {item.area && <span className={clsx('cc-navbar__key', `cc-navbar__key--${item.area}`)} aria-hidden />}
        {item.label}
      </>
    );
    const className = clsx('cc-navbar__link', active && 'cc-navbar__link--active');
    if (item.href) {
      const linkProps: NavbarLinkProps = {
        href: item.href,
        className,
        'aria-current': active ? 'page' : undefined,
        onClick: (event) => {
          setMenuOpen(false);
          if (!renderLink && onNavigate && isPlainLeftClick(event)) {
            event.preventDefault();
            onNavigate(item.id);
          }
        },
        children: label,
      };
      return (
        <li key={item.id}>
          {renderLink ? (
            renderLink(linkProps)
          ) : (
            <a
              href={linkProps.href}
              className={className}
              aria-current={linkProps['aria-current']}
              onClick={linkProps.onClick}
            >
              {label}
            </a>
          )}
        </li>
      );
    }
    return (
      <li key={item.id}>
        <button
          type="button"
          className={className}
          aria-current={active ? 'page' : undefined}
          onClick={() => {
            setMenuOpen(false);
            onNavigate?.(item.id);
          }}
        >
          {label}
        </button>
      </li>
    );
  };

  return (
    <header className="cc-navbar">
      <div className="cc-navbar__inner">
        <div className="cc-navbar__brand">
          {logo}
          {domain && <span className="cc-navbar__domain">{domain}</span>}
        </div>
        <button
          ref={menuButtonRef}
          type="button"
          className="cc-navbar__menu-button"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
          <span>{menuLabel}</span>
        </button>
        <nav
          ref={navRef}
          id={menuId}
          className={clsx('cc-navbar__nav', menuOpen && 'cc-navbar__nav--open')}
          aria-label={navLabel}
        >
          <ul className="cc-navbar__list">{items.map(renderItem)}</ul>
        </nav>
        <div className="cc-navbar__actions">{userMenu}</div>
      </div>
    </header>
  );
}

/** Rendered mark size in px for each logo size. */
const logoMarkPx = { sm: 24, md: 30, lg: 40 } as const;

/**
 * The CareConnect "Pulse C" mark on its evergreen tile. At 24px and below it draws the small
 * mark (heavier strokes, a single pulse peak) so it stays legible in tabs and tight bars.
 */
function CareConnectMark({ px }: { px: number }) {
  const small = px <= 24;
  return (
    <svg className="cc-logo__mark" width={px} height={px} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect className="cc-logo__tile" width="48" height="48" rx={small ? 11 : 12} />
      {small ? (
        <>
          <path className="cc-logo__c" d="M32.8 13.2 A14 14 0 1 0 32.8 34.8" strokeWidth="6" />
          <path className="cc-logo__pulse" d="M20 24 H26 L30.5 15.5 L35 24 H40.5" strokeWidth="5" />
        </>
      ) : (
        <>
          <path className="cc-logo__c" d="M33.2 14.6 A13 13 0 1 0 33.2 33.4" strokeWidth="4.4" />
          <path className="cc-logo__pulse" d="M19 24 H25.5 L28.5 17 L32.5 31 L35.3 24 H40" strokeWidth="3.4" />
        </>
      )}
    </svg>
  );
}

/**
 * The CareConnect logo: the "Pulse C" mark (a white C opening into a mint heartbeat on an evergreen
 * tile) beside the wordmark in sentence case. The tile stays evergreen in the dark theme too.
 */
export function CareConnectLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className={clsx('cc-logo', `cc-logo--${size}`)}>
      <CareConnectMark px={logoMarkPx[size]} />
      <span className="cc-logo__text">CareConnect</span>
    </div>
  );
}

export function PageContainer({
  children,
  title,
  actions,
  as: Tag = 'main',
}: {
  children: ReactNode;
  title?: string;
  actions?: ReactNode;
  /** Render as `div` when the app layout already provides the page's `<main>` landmark. */
  as?: 'main' | 'div';
}) {
  return (
    <Tag className="cc-page">
      {(title || actions) && (
        <div className="cc-page__header">
          {title && <h1 className="cc-page__title">{title}</h1>}
          {actions && <div className="cc-page__actions">{actions}</div>}
        </div>
      )}
      <div className="cc-page__content">{children}</div>
    </Tag>
  );
}
