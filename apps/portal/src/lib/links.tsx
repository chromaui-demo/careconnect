import type { ReactNode } from 'react';

export interface PortalLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

/** Renders an in-app link. Pages pass the router's Link; stories use a plain anchor. */
export type LinkRenderer = (props: PortalLinkProps) => ReactNode;

export const anchorLink: LinkRenderer = ({ href, className, children }) => (
  <a href={href} className={className}>
    {children}
  </a>
);
