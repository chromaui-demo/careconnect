import { Fragment, type ReactNode } from 'react';
import { CareConnectLogo } from '@careconnect/design-system';

export interface AppSidebarItem {
  id: string;
  label: string;
  href: string;
  /** Items with a group start a labelled section ("Back office"). */
  group?: string;
  /** Count shown at the end of the item, e.g. open tasks. Hidden when 0 or undefined. */
  count?: number;
  /** Accessible wording for the count, e.g. "open tasks". */
  countLabel?: string;
}

export interface AppSidebarLinkProps {
  href: string;
  className: string;
  'aria-current'?: 'page';
  onClick?: () => void;
  children: ReactNode;
}

export interface AppSidebarProps {
  items: AppSidebarItem[];
  activeItem?: string;
  /** Renders each link; pass a router Link in the app. Defaults to a plain anchor. */
  renderLink?: (props: AppSidebarLinkProps) => ReactNode;
  /** Called after a link is followed, e.g. to close the drawer on small screens. */
  onNavigate?: () => void;
  /** Shown under the logo in development, e.g. the demo domain. */
  domain?: string;
  id?: string;
}

const defaultLink = ({ href, children, ...props }: AppSidebarLinkProps) => (
  <a href={href} {...props}>
    {children}
  </a>
);

/**
 * The EHR's left navigation: the CareConnect mark, the clinical worklists with their live counts,
 * then the back-office group. Lives on the page ground; the current page is a white rounded item.
 */
export function AppSidebar({ items, activeItem, renderLink = defaultLink, onNavigate, domain, id }: AppSidebarProps) {
  return (
    <aside className="ehr-sidebar" id={id}>
      <div className="ehr-sidebar__brand">
        <CareConnectLogo />
        {domain && <span className="ehr-sidebar__domain">{domain}</span>}
      </div>
      <nav aria-label="Main navigation">
        <ul className="ehr-sidebar__list">
          {items.map((item, index) => {
            const startsGroup = item.group && item.group !== items[index - 1]?.group;
            const active = item.id === activeItem;
            return (
              <Fragment key={item.id}>
                {startsGroup && (
                  <li className="ehr-sidebar__group" aria-hidden>
                    {item.group}
                  </li>
                )}
                <li>
                  {renderLink({
                    href: item.href,
                    className: active ? 'ehr-sidebar__link ehr-sidebar__link--active' : 'ehr-sidebar__link',
                    'aria-current': active ? 'page' : undefined,
                    onClick: onNavigate,
                    children: (
                      <>
                        <span className="ehr-sidebar__label">{item.label}</span>
                        {item.count ? (
                          <span className="ehr-sidebar__count">
                            {item.count}
                            {item.countLabel && <span className="cc-visually-hidden"> {item.countLabel}</span>}
                          </span>
                        ) : null}
                      </>
                    ),
                  })}
                </li>
              </Fragment>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
