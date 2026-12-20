import clsx from 'clsx';
import { useMemo, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { Input } from '../Input';
import { useHorizontalOverflow } from '../../utils/focus';
import './DataGrid.css';

export interface DataGridColumn<T> {
  id: string;
  header: string;
  /** Keep `header` for screen readers but hide it visually, e.g. for an actions column. */
  hideHeader?: boolean;
  accessor: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  width?: string;
  /** Right-align the column and set its figures in tabular numerals (amounts, counts, times). */
  numeric?: boolean;
  /** Size the column to its content and never wrap it, e.g. for an actions column. Keeps actions reachable when other cells hold long text. */
  shrink?: boolean;
  /** Keep the cell on one line and cut it with an ellipsis; the full text stays available as a tooltip via `cellTitle`. */
  truncate?: boolean;
  /** Plain-text version of the cell, used as its `title` when `truncate` is set. */
  cellTitle?: (row: T) => string;
}

export interface DataGridRowLinkProps {
  href: string;
  className: string;
  children: ReactNode;
}

export interface DataGridProps<T> {
  columns: DataGridColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  /** Accessible name of the search field. Defaults to the placeholder without its ellipsis. */
  searchLabel?: string;
  searchFilter?: (row: T, query: string) => boolean;
  emptyMessage?: string;
  /** Mouse and keyboard (Enter) activation of a whole row. Prefer `getRowHref` when the row opens a page. */
  onRowClick?: (row: T) => void;
  /** URL a row opens. The primary cell renders it as a real link, so it can be focused, middle-clicked and copied. */
  getRowHref?: (row: T) => string;
  /** Column whose cell holds the row link. Defaults to the first column. */
  primaryColumn?: string;
  /** Render the row link with the app router, e.g. `({ href, ...p }) => <Link to={href} {...p} />`. Defaults to `<a>`. */
  renderRowLink?: (props: DataGridRowLinkProps) => ReactNode;
  /** Accessible name for the table. Defaults to "Table results". */
  label?: string;
  /** Noun used in the result count, e.g. `['patient', 'patients']`. */
  countLabel?: [singular: string, plural: string];
  /** Secondary line under the empty message, e.g. how to widen the search. */
  emptyDescription?: string;
  /** Action shown in the empty state, e.g. a "Clear filters" button. */
  emptyAction?: ReactNode;
  /** Show skeleton rows in place of data while it loads. */
  loading?: boolean;
  /** Number of skeleton rows shown while loading. Defaults to 5. */
  loadingRows?: number;
  /** Keys of rows to mark as selected. */
  selectedKeys?: string[];
  /** Cap the grid's height (e.g. `'420px'`); the body scrolls and the column heads stay pinned. */
  maxHeight?: string;
}

function SortGlyph({ state }: { state: 'none' | 'asc' | 'desc' }) {
  return (
    <svg
      className="cc-data-grid__sort-icon"
      viewBox="0 0 12 16"
      width="10"
      height="14"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M2 6l4-4 4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity={state === 'desc' ? 0.3 : 1}
      />
      <path
        d="M2 10l4 4 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity={state === 'asc' ? 0.3 : 1}
      />
    </svg>
  );
}

function EmptyGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"], [role="link"], [tabindex]';

export function DataGrid<T>({
  columns,
  rows,
  rowKey,
  searchPlaceholder = 'Search…',
  searchLabel,
  searchFilter,
  emptyMessage = 'No rows match your filters.',
  onRowClick,
  getRowHref,
  primaryColumn,
  renderRowLink,
  label = 'Table results',
  countLabel = ['row', 'rows'],
  emptyDescription,
  emptyAction,
  loading = false,
  loadingRows = 5,
  selectedKeys,
  maxHeight,
}: DataGridProps<T>) {
  const [query, setQuery] = useState('');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [scrollRef, overflowing] = useHorizontalOverflow<HTMLDivElement>();
  const linkColumn = primaryColumn ?? columns[0]?.id;

  const filtered = useMemo(() => {
    let result = rows;
    if (query && searchFilter) {
      result = result.filter((row) => searchFilter(row, query.toLowerCase()));
    }
    if (sortCol) {
      const col = columns.find((c) => c.id === sortCol);
      if (col?.sortValue) {
        result = [...result].sort((a, b) => {
          const av = col.sortValue!(a);
          const bv = col.sortValue!(b);
          const cmp = av < bv ? -1 : av > bv ? 1 : 0;
          return sortDir === 'asc' ? cmp : -cmp;
        });
      }
    }
    return result;
  }, [rows, query, searchFilter, sortCol, sortDir, columns]);

  const toggleSort = (colId: string) => {
    if (sortCol === colId) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colId);
      setSortDir('asc');
    }
  };

  const fromInteractive = (event: MouseEvent | KeyboardEvent) => {
    const target = event.target as HTMLElement;
    const row = event.currentTarget as HTMLElement;
    const hit = target.closest(INTERACTIVE);
    return Boolean(hit && hit !== row && row.contains(hit));
  };

  const activateRow = (row: T, event: MouseEvent<HTMLTableRowElement>) => {
    if (fromInteractive(event)) return;
    if (window.getSelection()?.toString()) return;
    if (onRowClick) {
      onRowClick(row);
      return;
    }
    if (getRowHref) {
      const link = event.currentTarget.querySelector<HTMLAnchorElement>('a.cc-data-grid__row-link');
      link?.click();
    }
  };

  const onRowKeyDown = (row: T, event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.key !== 'Enter' || fromInteractive(event) || !onRowClick) return;
    event.preventDefault();
    onRowClick(row);
  };

  const renderLink = (href: string, children: ReactNode) => {
    const className = 'cc-data-grid__row-link';
    if (renderRowLink) return renderRowLink({ href, className, children });
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  };

  const clickable = Boolean(onRowClick || getRowHref);
  // Rows only take focus when they have no link of their own to focus.
  const rowFocusable = Boolean(onRowClick && !getRowHref);
  const searchName = searchLabel ?? (searchPlaceholder.replace(/…|\.\.\.$/, '').trim() || 'Search');

  const cellClass = (col: DataGridColumn<T>) =>
    clsx(
      'cc-data-grid__cell',
      col.numeric && 'cc-data-grid__cell--numeric',
      col.shrink && 'cc-data-grid__cell--shrink',
      col.truncate && 'cc-data-grid__cell--truncate',
    );

  return (
    <div className={clsx('cc-data-grid', maxHeight && 'cc-data-grid--pinned')} aria-busy={loading || undefined}>
      {searchFilter && (
        <div className="cc-data-grid__toolbar">
          <Input
            type="search"
            aria-label={searchName}
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            icon={
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
                <path
                  d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            }
            fullWidth
          />
          <span className="cc-data-grid__count" role="status">
            {loading
              ? `Loading ${countLabel[1]}`
              : `${filtered.length} ${filtered.length === 1 ? countLabel[0] : countLabel[1]}`}
          </span>
        </div>
      )}
      <div
        ref={scrollRef}
        className="cc-data-grid__scroll"
        style={maxHeight ? { maxHeight } : undefined}
        {...(overflowing ? { tabIndex: 0, role: 'region', 'aria-label': `${label} (scrolls horizontally)` } : {})}
      >
        <table className="cc-data-grid__table" aria-label={label}>
          <thead>
            <tr>
              {columns.map((col) => {
                const sortable = Boolean(col.sortValue);
                const active = sortCol === col.id;
                const headerText = col.hideHeader ? (
                  <span className="cc-visually-hidden">{col.header}</span>
                ) : (
                  col.header
                );
                return (
                  <th
                    key={col.id}
                    scope="col"
                    style={{ width: col.width }}
                    className={clsx(
                      'cc-data-grid__header',
                      sortable && 'cc-data-grid__header--sortable',
                      active && 'cc-data-grid__header--active',
                      col.numeric && 'cc-data-grid__header--numeric',
                      col.shrink && 'cc-data-grid__header--shrink',
                    )}
                    aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {sortable ? (
                      <button type="button" className="cc-data-grid__sort" onClick={() => toggleSort(col.id)}>
                        {headerText}
                        <SortGlyph state={active ? sortDir : 'none'} />
                      </button>
                    ) : (
                      headerText
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading &&
              Array.from({ length: loadingRows }, (_, i) => (
                <tr key={`skeleton-${i}`} className="cc-data-grid__row cc-data-grid__row--skeleton" aria-hidden="true">
                  {columns.map((col, c) => (
                    <td key={col.id} className={cellClass(col)}>
                      <span
                        className="cc-data-grid__skeleton"
                        style={{ width: `${col.shrink ? 56 : 40 + ((i * 7 + c * 13) % 45)}%` }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            {!loading &&
              filtered.map((row) => {
                const href = getRowHref?.(row);
                const key = rowKey(row);
                const selected = selectedKeys?.includes(key);
                return (
                  <tr
                    key={key}
                    aria-selected={selectedKeys ? Boolean(selected) : undefined}
                    className={clsx(
                      'cc-data-grid__row',
                      clickable && 'cc-data-grid__row--clickable',
                      selected && 'cc-data-grid__row--selected',
                    )}
                    onClick={clickable ? (e) => activateRow(row, e) : undefined}
                    onKeyDown={rowFocusable ? (e) => onRowKeyDown(row, e) : undefined}
                    tabIndex={rowFocusable ? 0 : undefined}
                  >
                    {columns.map((col) => {
                      const content =
                        href && col.id === linkColumn ? renderLink(href, col.accessor(row)) : col.accessor(row);
                      return (
                        <td
                          key={col.id}
                          className={cellClass(col)}
                          title={col.truncate ? col.cellTitle?.(row) : undefined}
                        >
                          {col.truncate ? <span className="cc-data-grid__truncate">{content}</span> : content}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
          </tbody>
        </table>
        {!loading && filtered.length === 0 && (
          <div className="cc-data-grid__empty">
            <span className="cc-data-grid__empty-plate">
              <EmptyGlyph />
            </span>
            <p className="cc-data-grid__empty-title">{emptyMessage}</p>
            {emptyDescription && <p className="cc-data-grid__empty-description">{emptyDescription}</p>}
            {emptyAction}
          </div>
        )}
      </div>
    </div>
  );
}
