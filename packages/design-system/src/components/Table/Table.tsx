import clsx from 'clsx';
import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { useHorizontalOverflow } from '../../utils/focus';
import './Table.css';

export interface TableProps extends HTMLAttributes<HTMLTableElement> {
  /**
   * Accessible name for the table. Also names the scroll region that becomes keyboard-focusable
   * when the table is wider than its container. Defaults to `aria-label`, then "Table".
   */
  label?: string;
}

export function Table({ className, children, label, ...props }: TableProps) {
  const [wrapperRef, overflowing] = useHorizontalOverflow<HTMLDivElement>();
  const name = label ?? props['aria-label'];
  return (
    <div
      ref={wrapperRef}
      className="cc-table-wrapper"
      {...(overflowing
        ? { tabIndex: 0, role: 'region', 'aria-label': `${name ?? 'Table'} (scrolls horizontally)` }
        : {})}
    >
      <table className={clsx('cc-table', className)} aria-label={name} {...props}>
        {children}
      </table>
    </div>
  );
}

export function TableHead({ className, children, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className={clsx('cc-table__head', className)} {...props}>
      {children}
    </thead>
  );
}

export function TableBody({ className, children, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={clsx('cc-table__body', className)} {...props}>
      {children}
    </tbody>
  );
}

export function TableRow({
  className,
  children,
  clickable,
  ...props
}: HTMLAttributes<HTMLTableRowElement> & { clickable?: boolean }) {
  return (
    <tr className={clsx('cc-table__row', clickable && 'cc-table__row--clickable', className)} {...props}>
      {children}
    </tr>
  );
}

export interface TableHeaderProps extends ThHTMLAttributes<HTMLTableCellElement> {
  /** Keep the header text for screen readers but hide it visually, e.g. for an actions column. */
  visuallyHidden?: boolean;
}

export function TableHeader({ className, children, visuallyHidden, scope = 'col', ...props }: TableHeaderProps) {
  return (
    <th className={clsx('cc-table__header', className)} scope={scope} {...props}>
      {visuallyHidden ? <span className="cc-visually-hidden">{children}</span> : children}
    </th>
  );
}

export function TableCell({ className, children, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={clsx('cc-table__cell', className)} {...props}>
      {children}
    </td>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Render the title as a heading at this level (2–4) when the empty state stands in for a page section. Defaults to a paragraph. */
  headingLevel?: 2 | 3 | 4;
  /** Pictogram shown on the tile above the title. Defaults to a search glyph; pass `null` to hide it. */
  icon?: ReactNode;
}

const EMPTY_GLYPH = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function EmptyState({ title, description, action, headingLevel, icon = EMPTY_GLYPH }: EmptyStateProps) {
  const TitleTag = headingLevel ? (`h${headingLevel}` as const) : 'p';
  return (
    <div className="cc-empty-state">
      {icon && <span className="cc-empty-state__plate">{icon}</span>}
      <TitleTag className="cc-empty-state__title">{title}</TitleTag>
      {description && <p className="cc-empty-state__description">{description}</p>}
      {action}
    </div>
  );
}
