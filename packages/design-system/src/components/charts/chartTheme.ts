import { useSyncExternalStore } from 'react';

/**
 * CareConnect chart palette. Series take the service hues' deep inks, so a chart reads with the
 * same colour language as the rest of the product and every mark keeps 3:1 against the panel.
 * Values are CSS custom properties: SVG charts (Recharts) resolve them live, so they follow the
 * light and dark themes with no re-render. Canvas or option-based libraries (ECharts) need
 * concrete colours: use `useResolvedChartColors()`.
 */
export const chartColors = {
  primary: 'var(--cc-area-clinical-ink)',
  accent: 'var(--cc-area-billing-ink)',
  success: 'var(--cc-area-frontdesk-ink)',
  warning: 'var(--cc-area-labs-ink)',
  info: 'var(--cc-area-messages-ink)',
  error: 'var(--cc-accent-light)',
  muted: 'var(--cc-text-muted)',
  grid: 'var(--cc-border)',
  text: 'var(--cc-text-secondary)',
  /** Surface behind the plot; used for gaps between pie slices and bar outlines. */
  surface: 'var(--cc-bg-elevated)',
  /** Ink surface for tooltips, and the text on it. */
  ink: 'var(--cc-sign)',
  inkText: 'var(--cc-sign-text)',
};

export type ChartColorName = keyof typeof chartColors;

/** Series order: clinical sky ink, front-desk evergreen, labs amber, billing coral, messages lilac, alert coral. */
export const chartSeries = [
  chartColors.primary,
  chartColors.success,
  chartColors.warning,
  chartColors.accent,
  chartColors.info,
  chartColors.error,
];

const tickStyle = {
  fill: chartColors.text,
  fontSize: 12,
  fontFamily: 'var(--cc-font-body)',
  fontWeight: 500,
};

export const chartDefaults = {
  margin: { top: 8, right: 16, left: 0, bottom: 0 },
  cartesianGrid: { stroke: chartColors.grid, vertical: false, strokeDasharray: '2 4' },
  axis: { tick: tickStyle, axisLine: false, tickLine: false },
  /** Rounded bar tops. */
  barRadius: [6, 6, 0, 0] as [number, number, number, number],
  tooltip: {
    contentStyle: {
      borderRadius: 10,
      border: 'none',
      background: chartColors.ink,
      color: chartColors.inkText,
      boxShadow: 'var(--cc-shadow-lg)',
      fontFamily: 'var(--cc-font-body)',
      fontSize: 13,
      padding: '8px 12px',
    },
    labelStyle: {
      fontFamily: 'var(--cc-font-body)',
      fontWeight: 600,
      color: chartColors.inkText,
      marginBottom: 2,
    },
    itemStyle: { color: chartColors.inkText, padding: 0 },
    cursor: { fill: 'var(--cc-bg-muted)', stroke: 'var(--cc-border)', radius: 6 },
  },
  legend: {
    iconType: 'circle' as const,
    iconSize: 8,
    wrapperStyle: {
      fontFamily: 'var(--cc-font-body)',
      fontWeight: 500,
      fontSize: 13,
      color: 'var(--cc-text-secondary)',
      paddingTop: 8,
    },
  },
};

/** Resolves `var(--token)` to the colour currently computed on <html>. Returns the input unchanged otherwise. */
export function resolveChartColor(value: string): string {
  if (typeof window === 'undefined') return value;
  const match = /^var\((--[\w-]+)\)$/.exec(value);
  if (!match) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim() || value;
}

function subscribeToTheme(onChange: () => void) {
  if (typeof document === 'undefined') return () => {};
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  return () => observer.disconnect();
}

function themeKey() {
  return typeof document === 'undefined' ? 'light' : (document.documentElement.getAttribute('data-theme') ?? 'light');
}

/**
 * `chartColors` with every token resolved to a concrete colour for the current theme. Re-renders
 * when `data-theme` changes on <html>, so option-based charts (ECharts) follow the theme toggle.
 */
export function useResolvedChartColors(): Record<ChartColorName, string> & { fontDisplay: string; fontBody: string } {
  const theme = useSyncExternalStore(subscribeToTheme, themeKey, () => 'light');
  void theme;
  const resolved = Object.fromEntries(
    Object.entries(chartColors).map(([key, value]) => [key, resolveChartColor(value)]),
  ) as Record<ChartColorName, string>;
  const css = typeof window === 'undefined' ? null : getComputedStyle(document.documentElement);
  return {
    ...resolved,
    fontDisplay: css?.getPropertyValue('--cc-font-display').trim() || 'sans-serif',
    fontBody: css?.getPropertyValue('--cc-font-body').trim() || 'sans-serif',
  };
}
