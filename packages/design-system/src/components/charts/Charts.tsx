import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard } from './ChartCard';
import { chartColors, chartDefaults, chartSeries } from './chartTheme';
import {
  appointmentsByDayData,
  payerMixData,
  revenueTrendData,
  vitalsTrendData,
  waitTimeTrendData,
} from './sampleData';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export interface VitalsTrendChartProps {
  data?: typeof vitalsTrendData;
  height?: number;
}

export function VitalsTrendChart({ data = vitalsTrendData, height = 280 }: VitalsTrendChartProps) {
  const animate = !usePrefersReducedMotion();
  return (
    <ChartCard title="Blood pressure trend" subtitle="Last 7 days · mmHg" height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={chartDefaults.margin}>
          <CartesianGrid {...chartDefaults.cartesianGrid} />
          <XAxis dataKey="day" {...chartDefaults.axis} />
          <YAxis {...chartDefaults.axis} domain={[60, 140]} />
          <Tooltip {...chartDefaults.tooltip} />
          <Legend {...chartDefaults.legend} />
          <Line
            type="monotone"
            dataKey="systolic"
            name="Systolic"
            stroke={chartColors.primary}
            strokeWidth={2.5}
            dot={{ r: 3, strokeWidth: 2, fill: chartColors.surface }}
            isAnimationActive={animate}
          />
          <Line
            type="monotone"
            dataKey="diastolic"
            name="Diastolic"
            stroke={chartColors.info}
            strokeWidth={2.5}
            dot={{ r: 3, strokeWidth: 2, fill: chartColors.surface }}
            isAnimationActive={animate}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export interface AppointmentsBarChartProps {
  data?: typeof appointmentsByDayData;
  height?: number;
}

export function AppointmentsBarChart({ data = appointmentsByDayData, height = 280 }: AppointmentsBarChartProps) {
  const animate = !usePrefersReducedMotion();
  return (
    <ChartCard title="Appointments by day" subtitle="Scheduled vs completed" height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={chartDefaults.margin}>
          <CartesianGrid {...chartDefaults.cartesianGrid} />
          <XAxis dataKey="day" {...chartDefaults.axis} />
          <YAxis {...chartDefaults.axis} />
          <Tooltip {...chartDefaults.tooltip} />
          <Legend {...chartDefaults.legend} />
          <Bar
            dataKey="scheduled"
            name="Scheduled"
            fill={chartColors.success}
            radius={chartDefaults.barRadius}
            isAnimationActive={animate}
          />
          <Bar
            dataKey="completed"
            name="Completed"
            fill={chartColors.primary}
            radius={chartDefaults.barRadius}
            isAnimationActive={animate}
          />
          <Bar
            dataKey="noShow"
            name="No-show"
            fill={chartColors.error}
            radius={chartDefaults.barRadius}
            isAnimationActive={animate}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export interface PayerMixChartProps {
  data?: Array<{ name: string; value: number }>;
  height?: number;
  title?: string;
  subtitle?: string;
}

export function PayerMixChart({
  data = payerMixData,
  height = 280,
  title = 'Payer mix',
  subtitle = 'Active panel distribution',
}: PayerMixChartProps) {
  const animate = !usePrefersReducedMotion();
  return (
    <ChartCard title={title} subtitle={subtitle} height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          {/* Radii as a share of the space left once the legend is laid out, so
              the donut never runs under a legend that wraps in a narrow card. */}
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius="55%"
            outerRadius="85%"
            paddingAngle={1}
            stroke={chartColors.surface}
            strokeWidth={2}
            isAnimationActive={animate}
          >
            {data.map((_, i) => (
              <Cell key={data[i].name} fill={chartSeries[i % chartSeries.length]} />
            ))}
          </Pie>
          <Tooltip {...chartDefaults.tooltip} />
          <Legend {...chartDefaults.legend} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export interface WaitTimeAreaChartProps {
  data?: typeof waitTimeTrendData;
  height?: number;
}

export function WaitTimeAreaChart({ data = waitTimeTrendData, height = 280 }: WaitTimeAreaChartProps) {
  const animate = !usePrefersReducedMotion();
  return (
    <ChartCard title="Average wait time" subtitle="Minutes by hour · today" height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={chartDefaults.margin}>
          <CartesianGrid {...chartDefaults.cartesianGrid} />
          <XAxis dataKey="hour" {...chartDefaults.axis} />
          <YAxis {...chartDefaults.axis} />
          <Tooltip {...chartDefaults.tooltip} />
          <Area
            type="monotone"
            dataKey="minutes"
            name="Wait (min)"
            stroke={chartColors.success}
            fill={chartColors.success}
            fillOpacity={0.16}
            strokeWidth={2.5}
            isAnimationActive={animate}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export interface RevenueTrendChartProps {
  data?: typeof revenueTrendData;
  height?: number;
  title?: string;
  subtitle?: string;
}

export function RevenueTrendChart({
  data = revenueTrendData,
  height = 280,
  title = 'Charges vs collections',
  subtitle = 'Monthly RCM summary',
}: RevenueTrendChartProps) {
  const animate = !usePrefersReducedMotion();
  return (
    <ChartCard title={title} subtitle={subtitle} height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={chartDefaults.margin}>
          <CartesianGrid {...chartDefaults.cartesianGrid} />
          <XAxis dataKey="month" {...chartDefaults.axis} />
          <YAxis {...chartDefaults.axis} tickFormatter={(v) => `$${v / 1000}k`} />
          <Tooltip formatter={(v) => [`$${Number(v).toLocaleString()}`, '']} {...chartDefaults.tooltip} />
          <Legend {...chartDefaults.legend} />
          <Line
            type="monotone"
            dataKey="charges"
            name="Charges"
            stroke={chartColors.info}
            strokeDasharray="5 4"
            strokeWidth={2.5}
            isAnimationActive={animate}
          />
          <Line
            type="monotone"
            dataKey="collections"
            name="Collections"
            stroke={chartColors.accent}
            strokeWidth={2.5}
            isAnimationActive={animate}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export interface StatusCountBarChartProps {
  data: Array<{ name: string; count: number }>;
  height?: number;
  title?: string;
  subtitle?: string;
}

export function StatusCountBarChart({
  data,
  height = 280,
  title = 'Status breakdown',
  subtitle = 'Count by category',
}: StatusCountBarChartProps) {
  const animate = !usePrefersReducedMotion();
  return (
    <ChartCard title={title} subtitle={subtitle} height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={chartDefaults.margin}>
          <CartesianGrid {...chartDefaults.cartesianGrid} />
          <XAxis dataKey="name" {...chartDefaults.axis} />
          <YAxis {...chartDefaults.axis} allowDecimals={false} />
          <Tooltip {...chartDefaults.tooltip} />
          <Bar
            dataKey="count"
            name="Count"
            fill={chartColors.primary}
            radius={chartDefaults.barRadius}
            isAnimationActive={animate}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export interface MetricBarChartProps {
  data: Array<{ name: string; value: number }>;
  height?: number;
  title?: string;
  subtitle?: string;
  valueFormatter?: (value: number) => string;
}

export function MetricBarChart({
  data,
  height = 280,
  title = 'Key metrics',
  subtitle = 'Operational summary',
  valueFormatter = (v) => String(v),
}: MetricBarChartProps) {
  const animate = !usePrefersReducedMotion();
  return (
    <ChartCard title={title} subtitle={subtitle} height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={chartDefaults.margin}>
          <CartesianGrid {...chartDefaults.cartesianGrid} />
          <XAxis dataKey="name" {...chartDefaults.axis} />
          <YAxis {...chartDefaults.axis} tickFormatter={valueFormatter} />
          <Tooltip formatter={(v) => [valueFormatter(Number(v)), 'Value']} {...chartDefaults.tooltip} />
          <Bar
            dataKey="value"
            name="Value"
            fill={chartColors.primary}
            radius={chartDefaults.barRadius}
            isAnimationActive={animate}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export interface PaymentsBarChartProps {
  data: Array<{ payer: string; amount: number }>;
  height?: number;
  title?: string;
  subtitle?: string;
}

export function PaymentsBarChart({
  data,
  height = 280,
  title = 'Payments by payer',
  subtitle = 'Submitted claim amounts',
}: PaymentsBarChartProps) {
  const animate = !usePrefersReducedMotion();
  return (
    <ChartCard title={title} subtitle={subtitle} height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={chartDefaults.margin}>
          <CartesianGrid {...chartDefaults.cartesianGrid} />
          <XAxis dataKey="payer" {...chartDefaults.axis} />
          <YAxis {...chartDefaults.axis} tickFormatter={(v) => `$${Number(v).toLocaleString()}`} />
          <Tooltip formatter={(v) => [`$${Number(v).toLocaleString()}`, 'Amount']} {...chartDefaults.tooltip} />
          <Bar
            dataKey="amount"
            name="Amount"
            fill={chartColors.accent}
            radius={chartDefaults.barRadius}
            isAnimationActive={animate}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export { ChartCard } from './ChartCard';
export type { ChartCardProps } from './ChartCard';
