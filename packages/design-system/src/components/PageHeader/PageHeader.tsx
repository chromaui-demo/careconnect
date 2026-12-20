import clsx from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';
import { AreaSign, type CareArea } from '../AreaSign';
import { Breadcrumb, type BreadcrumbItem } from '../Breadcrumb';
import './PageHeader.css';

export interface PageHeaderProps extends HTMLAttributes<HTMLElement> {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  /** Shows the area's small hue tile beside the title. */
  area?: CareArea;
}

export function PageHeader({ title, subtitle, breadcrumbs, actions, area, className, ...props }: PageHeaderProps) {
  return (
    <header className={clsx('cc-page-header', className)} {...props}>
      <div className="cc-page-header__main">
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
        <div className="cc-page-header__heading">
          {area && <AreaSign area={area} size="md" className="cc-page-header__sign" />}
          <h1 className="cc-page-header__title">{title}</h1>
        </div>
        {subtitle && <p className="cc-page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="cc-page-header__actions">{actions}</div>}
    </header>
  );
}
