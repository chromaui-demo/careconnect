import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { chartColors } from '@careconnect/design-system';

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
}

interface BaseChartProps<T> {
  /** Says exactly what is plotted, e.g. "Billed charges by payer". */
  title: string;
  /** Scope and source, e.g. "Submitted, rejected and denied claims · by date of service". */
  subtitle?: string;
  data: T[];
  xKey: keyof T & string;
  /** Header of the first column in the screen-reader table, e.g. "Month". */
  xLabel: string;
  series: ChartSeries[];
  formatX?: (value: string) => string;
  formatY?: (value: number) => string;
  height?: number;
  action?: ReactNode;
}

/** Chart frame with an h2 title, so a chart that is a page section never skips a heading level. */
function ChartFrame({
  title,
  subtitle,
  action,
  height,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  height: number;
  children: ReactNode;
}) {
  return (
    <section className="cc-chart-card bo-chart">
      <div className="cc-chart-card__header">
        <div>
          <h2 className="cc-chart-card__title">{title}</h2>
          {subtitle && <p className="cc-chart-card__subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="bo-chart__body" style={{ height }}>
        {children}
      </div>
    </section>
  );
}

const axis = { tick: { fill: chartColors.text, fontSize: 12 }, axisLine: false, tickLine: false } as const;
const tooltipStyle = { borderRadius: 8, border: `1px solid ${chartColors.grid}` };

/**
 * The same numbers as a table, for screen readers and for anyone who needs the
 * exact values the bars and lines only approximate.
 */
function DataTable<T>({ title, data, xKey, xLabel, series, formatX, formatY }: BaseChartProps<T>) {
  const fx = formatX ?? String;
  const fy = formatY ?? ((v: number) => String(v));
  return (
    <div className="cc-visually-hidden">
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{xLabel}</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              <th scope="row">{fx(String(row[xKey]))}</th>
              {series.map((s) => {
                const v = (row as Record<string, unknown>)[s.key];
                return <td key={s.key}>{v === null || v === undefined ? '—' : fy(Number(v))}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BackofficeBarChart<T>(props: BaseChartProps<T> & { stacked?: boolean }) {
  const { title, subtitle, data, xKey, series, formatX, formatY, height = 260, action, stacked } = props;
  return (
    <ChartFrame title={title} subtitle={subtitle} height={height} action={action}>
      <div aria-hidden className="bo-chart-canvas">
        <ResponsiveContainer width="100%" height={height}>
          <BarChart
            accessibilityLayer={false}
            data={data as Record<string, unknown>[]}
            margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
            <XAxis dataKey={String(xKey)} {...axis} tickFormatter={formatX} />
            <YAxis {...axis} tickFormatter={formatY} allowDecimals={false} width={72} />
            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={(l) => (formatX ? formatX(String(l)) : String(l))}
              formatter={(v, name) => [formatY ? formatY(Number(v)) : String(v), name]}
            />
            {series.length > 1 && <Legend />}
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color}
                stackId={stacked ? 'stack' : undefined}
                radius={stacked && i < series.length - 1 ? 0 : [4, 4, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable {...props} />
    </ChartFrame>
  );
}

export function BackofficeLineChart<T>(
  props: BaseChartProps<T> & {
    /** Shaded normal range, e.g. a lab reference interval. */
    band?: { low?: number | null; high?: number | null; label: string };
    yDomain?: [number | 'auto', number | 'auto'];
  },
) {
  const { title, subtitle, data, xKey, series, formatX, formatY, height = 260, action, band, yDomain } = props;
  return (
    <ChartFrame title={title} subtitle={subtitle} height={height} action={action}>
      <div aria-hidden className="bo-chart-canvas">
        <ResponsiveContainer width="100%" height={height}>
          <LineChart
            accessibilityLayer={false}
            data={data as Record<string, unknown>[]}
            margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
            <XAxis dataKey={String(xKey)} {...axis} tickFormatter={formatX} />
            <YAxis {...axis} tickFormatter={formatY} domain={yDomain ?? ['auto', 'auto']} width={56} />
            {band && (band.low != null || band.high != null) && (
              <ReferenceArea
                y1={band.low ?? undefined}
                y2={band.high ?? undefined}
                fill={chartColors.success}
                fillOpacity={0.08}
                stroke="none"
                ifOverflow="extendDomain"
                label={{ value: band.label, position: 'insideTopRight', fill: chartColors.text, fontSize: 11 }}
              />
            )}
            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={(l) => (formatX ? formatX(String(l)) : String(l))}
              formatter={(v, name) => [formatY ? formatY(Number(v)) : String(v), name]}
            />
            {series.length > 1 && <Legend />}
            {series.map((s) => (
              <Line
                key={s.key}
                type="linear"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DataTable {...props} />
    </ChartFrame>
  );
}

export { chartColors };
