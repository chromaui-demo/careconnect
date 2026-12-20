import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  AppointmentsBarChart,
  MetricBarChart,
  PayerMixChart,
  PaymentsBarChart,
  RevenueTrendChart,
  StatusCountBarChart,
  VitalsTrendChart,
  WaitTimeAreaChart,
} from './Charts';
import { ChartCard } from './ChartCard';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { chartColors } from './chartTheme';
import { sparklineData } from './sampleData';
import { figmaDesign } from '../../figma/links';

const meta: Meta = {
  title: 'Charts/Clinical Dashboard',
  tags: ['autodocs'],
  parameters: { design: figmaDesign('Charts/Clinical Dashboard'), layout: 'padded' },
};

export default meta;
type Story = StoryObj;

export const VitalsTrend: Story = { render: () => <VitalsTrendChart /> };
export const AppointmentsByDay: Story = { render: () => <AppointmentsBarChart /> };
export const PayerMix: Story = { render: () => <PayerMixChart /> };

/** The billing Claims page's card: narrow and short, with a legend that wraps. */
export const PayerMixNarrowCard: Story = {
  name: 'Payer mix in a narrow card',
  render: () => (
    <div style={{ width: 340 }}>
      <PayerMixChart
        title="Payer mix"
        height={220}
        data={[
          { name: 'Lakeshore Health Plan', value: 1360 },
          { name: 'Prairie Mutual Health', value: 1750 },
          { name: 'Keystone Benefit Plan', value: 1140 },
          { name: 'Summit Care Alliance', value: 860 },
        ]}
      />
    </div>
  ),
};
export const WaitTimeTrend: Story = { render: () => <WaitTimeAreaChart /> };
export const RevenueTrend: Story = { render: () => <RevenueTrendChart /> };

export const StatusBreakdown: Story = {
  render: () => (
    <StatusCountBarChart
      data={[
        { name: 'Scheduled', count: 24 },
        { name: 'In office', count: 8 },
        { name: 'Completed', count: 18 },
        { name: 'Cancelled', count: 3 },
      ]}
      title="Visits by status"
      subtitle="Report data example"
    />
  ),
};

export const PracticeMetrics: Story = {
  render: () => (
    <MetricBarChart
      data={[
        { name: 'Patients', value: 420 },
        { name: 'Signed', value: 1280 },
        { name: 'Open claims', value: 86 },
        { name: 'Unmatched ERAs', value: 12 },
      ]}
      title="Practice KPIs"
    />
  ),
};

export const PaymentsByPayer: Story = {
  render: () => (
    <PaymentsBarChart
      data={[
        { payer: 'Lakeshore Health Plan', amount: 12400 },
        { payer: 'Medicare', amount: 9800 },
        { payer: 'Prairie Mutual Health', amount: 7600 },
      ]}
    />
  ),
};

export const OperationsDashboard: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
      <VitalsTrendChart height={240} />
      <AppointmentsBarChart height={240} />
      <WaitTimeAreaChart height={240} />
      <PayerMixChart height={240} />
      <RevenueTrendChart height={240} />
    </div>
  ),
};

export const Sparkline: Story = {
  render: () => (
    <ChartCard title="Queue depth" subtitle="Last 7 intervals" height={80}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={sparklineData}>
          <Area
            type="monotone"
            dataKey="v"
            stroke={chartColors.primary}
            fill={chartColors.primary}
            fillOpacity={0.16}
            strokeWidth={2}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  ),
};
