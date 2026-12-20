import type { CSSProperties, ReactNode } from 'react';
import {
  AppointmentStatusFilter,
  AppointmentsFilterBar,
  type AppointmentsFilterBarProps,
} from '../AppointmentsFilterBar';
import { DataGrid, type DataGridColumn, type DataGridRowLinkProps } from '@careconnect/design-system';

export interface TrackingBoardViewProps<T extends { id: string }> {
  filters: AppointmentsFilterBarProps;
  /** One compact line above the filters, e.g. who is waiting longest. */
  summary?: ReactNode;
  gridColumns: DataGridColumn<T>[];
  gridRows: T[];
  /** Each row opens this URL; the patient cell renders it as a real link. */
  getRowHref?: (row: T) => string;
  renderRowLink?: (props: DataGridRowLinkProps) => ReactNode;
  emptyMessage?: string;
  /** Replaces the grid, e.g. for a load error or an empty day. */
  status?: ReactNode;
  footer?: ReactNode;
}

/**
 * Front-desk board: the summary panels, the search and filter controls, then one rounded queue panel
 * with the status chips over the list of visits. Every filter applies as it changes.
 */
export function TrackingBoardView<T extends { id: string }>({
  filters,
  summary,
  gridColumns,
  gridRows,
  getRowHref,
  renderRowLink,
  emptyMessage,
  status,
  footer,
}: TrackingBoardViewProps<T>) {
  return (
    <div className="cc-stack cc-board">
      {summary}
      <AppointmentsFilterBar {...filters} hideStatus />
      <section
        className="cc-board__panel ehr-enter"
        style={{ '--ehr-enter-index': 4 } as CSSProperties}
        aria-label="Visit queue"
      >
        <AppointmentStatusFilter
          activeTab={filters.activeTab}
          onTabChange={filters.onTabChange}
          statusTabs={filters.statusTabs}
          note={filters.note}
        />
        {status ?? (
          <DataGrid
            label="Visits"
            columns={gridColumns}
            rows={gridRows}
            rowKey={(r) => r.id}
            getRowHref={getRowHref}
            renderRowLink={renderRowLink}
            emptyMessage={emptyMessage}
          />
        )}
      </section>
      {footer}
    </div>
  );
}
