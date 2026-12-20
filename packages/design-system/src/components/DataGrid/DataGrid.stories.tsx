import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, within } from 'storybook/test';
import { Badge, formatStatusLabel } from '../Badge';
import { Button } from '../Button';
import { DataGrid } from './DataGrid';
import { figmaDesign } from '../../figma/links';

interface ClaimRow {
  id: string;
  patient: string;
  payer: string;
  amount: number;
  status: 'submitted' | 'paid' | 'denied';
}

const claims: ClaimRow[] = [
  { id: 'CLM-9012', patient: 'Alice Smith', payer: 'Lakeshore Health Plan', amount: 420, status: 'submitted' },
  { id: 'CLM-9013', patient: 'Bob Johnson', payer: 'Medicare', amount: 890, status: 'paid' },
  { id: 'CLM-9014', patient: 'Charlie Williams', payer: 'Medicaid', amount: 210, status: 'denied' },
  { id: 'CLM-9015', patient: 'Diana Lee', payer: 'Summit Care Alliance', amount: 560, status: 'submitted' },
];

const meta: Meta<typeof DataGrid> = {
  title: 'Components/DataGrid',
  parameters: { design: figmaDesign('Components/DataGrid') },
  component: DataGrid,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DataGrid>;

export const ClaimsList: Story = {
  render: () => (
    <DataGrid<ClaimRow>
      rows={claims}
      rowKey={(r) => r.id}
      searchFilter={(row, q) =>
        row.patient.toLowerCase().includes(q) || row.payer.toLowerCase().includes(q) || row.id.toLowerCase().includes(q)
      }
      searchPlaceholder="Search claims, patients, payers…"
      columns={[
        { id: 'id', header: 'Claim', accessor: (r) => r.id, sortValue: (r) => r.id },
        { id: 'patient', header: 'Patient', accessor: (r) => r.patient, sortValue: (r) => r.patient },
        { id: 'payer', header: 'Payer', accessor: (r) => r.payer, sortValue: (r) => r.payer },
        {
          id: 'amount',
          header: 'Amount',
          accessor: (r) => `$${r.amount.toFixed(2)}`,
          sortValue: (r) => r.amount,
          numeric: true,
        },
        {
          id: 'status',
          header: 'Status',
          accessor: (r) => (
            <Badge variant={r.status === 'paid' ? 'success' : r.status === 'denied' ? 'error' : 'info'}>
              {formatStatusLabel(r.status)}
            </Badge>
          ),
          sortValue: (r) => r.status,
        },
        {
          id: 'actions',
          header: 'Actions',
          hideHeader: true,
          shrink: true,
          accessor: () => (
            <Button size="sm" variant="ghost">
              View
            </Button>
          ),
        },
      ]}
    />
  ),
};

export const Hover: Story = {
  render: () => (
    <DataGrid<ClaimRow>
      rows={claims}
      rowKey={(r) => r.id}
      onRowClick={() => {}}
      columns={[
        { id: 'id', header: 'Claim', accessor: (r) => r.id, sortValue: (r) => r.id },
        { id: 'patient', header: 'Patient', accessor: (r) => r.patient, sortValue: (r) => r.patient },
        { id: 'payer', header: 'Payer', accessor: (r) => r.payer, sortValue: (r) => r.payer },
        {
          id: 'status',
          header: 'Status',
          accessor: (r) => (
            <Badge variant={r.status === 'paid' ? 'success' : r.status === 'denied' ? 'error' : 'info'}>
              {formatStatusLabel(r.status)}
            </Badge>
          ),
          sortValue: (r) => r.status,
        },
      ]}
    />
  ),
  parameters: { pseudo: { hover: '.cc-data-grid__row--clickable' } },
};

export const Empty: Story = {
  render: () => (
    <DataGrid<ClaimRow>
      rows={[]}
      rowKey={(r) => r.id}
      searchFilter={(row, q) =>
        row.patient.toLowerCase().includes(q) || row.payer.toLowerCase().includes(q) || row.id.toLowerCase().includes(q)
      }
      searchPlaceholder="Search claims, patients, payers…"
      emptyDescription="Claims appear here once a visit is coded and submitted to the payer."
      columns={[
        { id: 'id', header: 'Claim', accessor: (r) => r.id },
        { id: 'patient', header: 'Patient', accessor: (r) => r.patient },
        { id: 'payer', header: 'Payer', accessor: (r) => r.payer },
      ]}
    />
  ),
};

export const SearchFiltersRows: Story = {
  ...ClaimsList,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('4 rows')).toBeInTheDocument();
    await userEvent.type(canvas.getByPlaceholderText('Search claims, patients, payers…'), 'medicare');
    await expect(canvas.getByText('1 row')).toBeInTheDocument();
    await expect(canvas.getByRole('cell', { name: 'Bob Johnson' })).toBeInTheDocument();
    await expect(canvas.queryByRole('cell', { name: 'Alice Smith' })).not.toBeInTheDocument();
  },
};

export const SearchWithNoMatches: Story = {
  ...ClaimsList,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByPlaceholderText('Search claims, patients, payers…'), 'prairie');
    await expect(canvas.getByText('0 rows')).toBeInTheDocument();
    await expect(canvas.getByText('No rows match your filters.')).toBeInTheDocument();
  },
};

export const SortsByAmount: Story = {
  ...ClaimsList,
  play: async ({ canvas, userEvent }) => {
    const amount = canvas.getByRole('columnheader', { name: 'Amount' });
    const firstPatient = () => within(canvas.getAllByRole('row')[1]).getAllByRole('cell')[1];

    const sortButton = within(amount).getByRole('button', { name: /Amount/ });

    sortButton.focus();
    await userEvent.keyboard('{Enter}');
    await expect(amount).toHaveAttribute('aria-sort', 'ascending');
    await expect(firstPatient()).toHaveTextContent('Charlie Williams');

    await userEvent.click(sortButton);
    await expect(amount).toHaveAttribute('aria-sort', 'descending');
    await expect(firstPatient()).toHaveTextContent('Bob Johnson');
  },
};

export const RowsOpenFromTheKeyboard: Story = {
  render: function Render() {
    const [opened, setOpened] = useState('');
    return (
      <>
        <DataGrid
          label="Claims"
          columns={[
            { id: 'id', header: 'Claim', accessor: (r: { id: string; patient: string }) => r.id },
            { id: 'patient', header: 'Patient', accessor: (r: { id: string; patient: string }) => r.patient },
          ]}
          rows={[
            { id: 'CLM-1001', patient: 'Alice Smith' },
            { id: 'CLM-1002', patient: 'Bob Johnson' },
          ]}
          rowKey={(r) => r.id}
          onRowClick={(r) => setOpened(r.id)}
        />
        <p>Opened: {opened || 'none'}</p>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByText('Opened: CLM-1001')).toBeInTheDocument();
  },
};

export const RowLinks: Story = {
  render: () => (
    <DataGrid
      label="Claims"
      columns={[
        { id: 'id', header: 'Claim', accessor: (r: { id: string; patient: string }) => r.id },
        { id: 'patient', header: 'Patient', accessor: (r: { id: string; patient: string }) => r.patient },
        { id: 'actions', header: 'Actions', hideHeader: true, accessor: () => '' },
      ]}
      rows={[
        { id: 'CLM-1001', patient: 'Alice Smith' },
        { id: 'CLM-1002', patient: 'Bob Johnson' },
      ]}
      rowKey={(r) => r.id}
      getRowHref={(r) => `#claims/${r.id}`}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'CLM-1001' })).toHaveAttribute('href', '#claims/CLM-1001');
    await expect(canvas.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();
  },
};

const claimColumns = [
  { id: 'id', header: 'Claim', shrink: true, accessor: (r: ClaimRow) => r.id, sortValue: (r: ClaimRow) => r.id },
  { id: 'patient', header: 'Patient', accessor: (r: ClaimRow) => r.patient, sortValue: (r: ClaimRow) => r.patient },
  { id: 'payer', header: 'Payer', accessor: (r: ClaimRow) => r.payer, sortValue: (r: ClaimRow) => r.payer },
  {
    id: 'amount',
    header: 'Amount',
    numeric: true,
    accessor: (r: ClaimRow) => `$${r.amount.toFixed(2)}`,
    sortValue: (r: ClaimRow) => r.amount,
  },
  {
    id: 'status',
    header: 'Status',
    accessor: (r: ClaimRow) => (
      <Badge variant={r.status === 'paid' ? 'success' : r.status === 'denied' ? 'error' : 'info'}>
        {formatStatusLabel(r.status)}
      </Badge>
    ),
  },
  {
    id: 'actions',
    header: 'Actions',
    hideHeader: true,
    shrink: true,
    accessor: () => (
      <div style={{ display: 'flex', gap: 8 }}>
        <Button size="sm" variant="secondary">
          View
        </Button>
        <Button size="sm">Resubmit</Button>
      </div>
    ),
  },
];

/** Skeleton rows hold the table's shape while claims load; the count reads "Loading claims". */
export const Loading: Story = {
  render: () => (
    <DataGrid<ClaimRow>
      label="Claims"
      rows={[]}
      rowKey={(r) => r.id}
      loading
      countLabel={['claim', 'claims']}
      searchFilter={() => true}
      searchPlaceholder="Search claims, patients, payers…"
      columns={claimColumns}
    />
  ),
};

/** A selected row is tinted with the primary subtle colour and exposes `aria-selected`. */
export const SelectedRow: Story = {
  render: () => (
    <DataGrid<ClaimRow>
      label="Claims"
      rows={claims}
      rowKey={(r) => r.id}
      onRowClick={() => {}}
      selectedKeys={['CLM-9014']}
      columns={claimColumns}
    />
  ),
};

/**
 * CC-103: a very long patient name wraps inside its cell, and the shrink actions column keeps both
 * buttons on screen at a narrow width.
 */
export const LongPatientNames: Story = {
  render: () => (
    <div style={{ maxWidth: 720 }}>
      <DataGrid<ClaimRow>
        label="Claims"
        rows={[
          {
            id: 'CLM-9101',
            patient: 'Maria Guadalupe Fernández-Castellanos de la Cruz Villanueva',
            payer: 'Keystone Benefit Plan',
            amount: 1280.5,
            status: 'submitted',
          },
          ...claims.slice(0, 2),
        ]}
        rowKey={(r) => r.id}
        columns={claimColumns}
      />
    </div>
  ),
};

/** With `maxHeight` the body scrolls and the column heads stay pinned. */
export const PinnedHeader: Story = {
  render: () => (
    <DataGrid<ClaimRow>
      label="Claims"
      maxHeight="320px"
      rows={Array.from({ length: 12 }, (_, i) => ({
        ...claims[i % claims.length],
        id: `CLM-${9200 + i}`,
      }))}
      rowKey={(r) => r.id}
      columns={claimColumns}
    />
  ),
};
