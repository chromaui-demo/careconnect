import clsx from 'clsx';
import { Fragment, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import type { CareArea } from '../AreaSign';
import './Sidebar.css';

export interface SidebarItem {
  id: string;
  label: string;
  /** Destination URL. Items with an `href` render as real links (open in new tab, copy link). */
  href?: string;
  /** A decorative glyph shown before the label. Prefer an authored SVG (or `area`) over text. */
  icon?: ReactNode;
  /** Shows the area's hue dot before the label. */
  area?: CareArea;
  active?: boolean;
  badge?: string | number;
  /** Section heading shown above this item when it differs from the previous item's group. */
  group?: string;
}

export interface SidebarLinkProps {
  href: string;
  className: string;
  'aria-current'?: 'page';
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  children: ReactNode;
}

export interface SidebarProps extends Omit<HTMLAttributes<HTMLElement>, 'onSelect'> {
  items: SidebarItem[];
  footer?: ReactNode;
  /** Shown above the list, e.g. the app's logo when the sidebar is the app shell. */
  header?: ReactNode;
  /** Called when an item is chosen. For items with `href` it runs on plain left-clicks only. */
  onItemSelect?: (id: string) => void;
  /**
   * Render item links with the app router, e.g. `({ href, ...p }) => <Link to={href} {...p} />`.
   * Defaults to `<a href>`, which hands plain left-clicks to `onItemSelect` when it is set.
   */
  renderLink?: (props: SidebarLinkProps) => ReactNode;
  /** Accessible name of the navigation landmark. Must differ from the app's main navigation. */
  label?: string;
}

function isPlainLeftClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function Sidebar({
  items,
  footer,
  header,
  onItemSelect,
  renderLink,
  label = 'Section navigation',
  className,
  ...props
}: SidebarProps) {
  const renderContent = (item: SidebarItem) => (
    <>
      {item.area && <span className={clsx('cc-sidebar__key', `cc-sidebar__key--${item.area}`)} aria-hidden />}
      {item.icon && (
        <span className="cc-sidebar__icon" aria-hidden>
          {item.icon}
        </span>
      )}
      <span className="cc-sidebar__label">{item.label}</span>
      {item.badge !== undefined && <span className="cc-sidebar__badge">{item.badge}</span>}
    </>
  );

  const renderItem = (item: SidebarItem) => {
    const className = clsx('cc-sidebar__item', item.active && 'cc-sidebar__item--active');
    const current = item.active ? ('page' as const) : undefined;
    if (item.href) {
      const linkProps: SidebarLinkProps = {
        href: item.href,
        className,
        'aria-current': current,
        onClick: (event) => {
          if (!renderLink && onItemSelect && isPlainLeftClick(event)) {
            event.preventDefault();
            onItemSelect(item.id);
          }
        },
        children: renderContent(item),
      };
      return renderLink ? (
        renderLink(linkProps)
      ) : (
        <a href={linkProps.href} className={className} aria-current={current} onClick={linkProps.onClick}>
          {linkProps.children}
        </a>
      );
    }
    return (
      <button type="button" className={className} aria-current={current} onClick={() => onItemSelect?.(item.id)}>
        {renderContent(item)}
      </button>
    );
  };

  return (
    <nav className={clsx('cc-sidebar', className)} aria-label={label} {...props}>
      {header && <div className="cc-sidebar__header">{header}</div>}
      <ul className="cc-sidebar__list">
        {items.map((item, index) => {
          const showGroup = item.group && item.group !== items[index - 1]?.group;
          return (
            <Fragment key={item.id}>
              {showGroup && (
                <li className="cc-sidebar__group" aria-hidden="true">
                  {item.group}
                </li>
              )}
              <li>{renderItem(item)}</li>
            </Fragment>
          );
        })}
      </ul>
      {footer && <div className="cc-sidebar__footer">{footer}</div>}
    </nav>
  );
}
