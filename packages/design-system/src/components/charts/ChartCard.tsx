import clsx from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';
import './ChartCard.css';

export interface ChartCardProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  height?: number;
  /** Heading level of the title. Use h2 when the chart is a top-level section of a page. */
  titleAs?: 'h2' | 'h3' | 'h4';
  children: ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  action,
  height = 280,
  titleAs: Title = 'h3',
  className,
  children,
  ...props
}: ChartCardProps) {
  return (
    <div className={clsx('cc-chart-card', className)} {...props}>
      <div className="cc-chart-card__header">
        <div>
          <Title className="cc-chart-card__title">{title}</Title>
          {subtitle && <p className="cc-chart-card__subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="cc-chart-card__body" style={{ height }}>
        {children}
      </div>
    </div>
  );
}
