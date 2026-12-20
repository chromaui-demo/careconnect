import type { ReactNode } from 'react';
import { PageContainer, PageHeader, type BreadcrumbItem } from '@careconnect/design-system';

export interface PortalPageProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Trail shown above the title. */
  breadcrumbs?: BreadcrumbItem[];
  /** Shown above the header, e.g. the booking step indicator. */
  lead?: ReactNode;
  children: ReactNode;
}

/**
 * Every signed-in page: one content width, one header, one vertical rhythm. The header is the
 * sentence-case headline alone (no area tile beside it), so one thing leads each page.
 */
export function PortalPage({ title, subtitle, actions, breadcrumbs, lead, children }: PortalPageProps) {
  return (
    <PageContainer as="div">
      {lead}
      <PageHeader title={title} subtitle={subtitle} actions={actions} breadcrumbs={breadcrumbs} />
      <div className="cc-stack cc-stack--lg">{children}</div>
    </PageContainer>
  );
}
