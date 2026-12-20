import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import {
  PageContainer as BasePageContainer,
  PageHeader,
  type BreadcrumbItem,
  type CareArea,
} from '@careconnect/design-system';
import './page.css';

/** Which area of care each part of the EHR belongs to. Reports and admin carry no area. */
export function areaForPath(pathname: string): CareArea | undefined {
  if (/^\/(encounter|telemed|tasks)/.test(pathname)) return 'clinical';
  if (/^\/(labs|radiology)/.test(pathname)) return 'labs';
  if (pathname.startsWith('/billing')) return 'billing';
  if (/^\/(visits|visit\/|patients|patient\/|fax)/.test(pathname)) return 'frontdesk';
  return undefined;
}

export interface PageHeaderBlockProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  /** The page's area of care, written to `data-area` for page-level accents. */
  area?: CareArea;
}

/**
 * EHR page header: a sentence-case title with one line of context under it and the page's
 * actions as pills on the right.
 */
export function PageHeaderBlock({ title, subtitle, actions, breadcrumbs, area }: PageHeaderBlockProps) {
  return (
    <PageHeader
      className="ehr-page-header"
      data-area={area}
      title={title}
      subtitle={subtitle}
      actions={actions}
      breadcrumbs={breadcrumbs}
    />
  );
}

export interface PageContainerProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  /** Overrides the area the route belongs to. Pass `null` for none. */
  area?: CareArea | null;
  as?: 'main' | 'div';
}

/** EHR page frame: the design-system page container with the EHR page header. */
export function PageContainer({ children, title, subtitle, actions, breadcrumbs, area, as }: PageContainerProps) {
  const { pathname } = useLocation();
  const resolved = area === null ? undefined : (area ?? areaForPath(pathname));
  return (
    <BasePageContainer as={as}>
      {(title || actions) && (
        <PageHeaderBlock
          title={title ?? ''}
          subtitle={subtitle}
          actions={actions}
          breadcrumbs={breadcrumbs}
          area={resolved}
        />
      )}
      {children}
    </BasePageContainer>
  );
}
