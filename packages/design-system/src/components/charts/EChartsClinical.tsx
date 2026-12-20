import ReactECharts from 'echarts-for-react';
import { ChartCard } from '../charts/ChartCard';
import { useResolvedChartColors } from '../charts/chartTheme';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export interface ClinicalRadarChartProps {
  height?: number;
}

export function ClinicalRadarChart({ height = 280 }: ClinicalRadarChartProps) {
  const animate = !usePrefersReducedMotion();
  const chartColors = useResolvedChartColors();
  const option = {
    animation: animate,
    color: [chartColors.info, chartColors.primary],
    textStyle: { fontFamily: chartColors.fontBody },
    tooltip: {
      backgroundColor: chartColors.ink,
      borderWidth: 0,
      padding: [8, 12],
      textStyle: { color: chartColors.inkText, fontFamily: chartColors.fontBody, fontSize: 13 },
      extraCssText: 'border-radius: 10px; box-shadow: var(--cc-shadow-lg);',
    },
    legend: {
      bottom: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: chartColors.text, fontFamily: chartColors.fontBody, fontWeight: 500, fontSize: 12 },
    },
    radar: {
      indicator: [
        { name: 'Pain', max: 10 },
        { name: 'Mobility', max: 10 },
        { name: 'Sleep', max: 10 },
        { name: 'Mood', max: 10 },
        { name: 'Energy', max: 10 },
      ],
      shape: 'polygon',
      axisName: { color: chartColors.text, fontFamily: chartColors.fontBody, fontWeight: 500, fontSize: 12 },
      splitLine: { lineStyle: { color: chartColors.grid } },
      splitArea: { show: false },
      axisLine: { lineStyle: { color: chartColors.grid } },
    },
    series: [
      {
        type: 'radar',
        symbol: 'rect',
        symbolSize: 6,
        lineStyle: { width: 2.5 },
        areaStyle: { opacity: 0.12 },
        data: [
          { value: [3, 7, 6, 8, 5], name: 'Baseline' },
          { value: [2, 8, 7, 8, 6], name: 'Today' },
        ],
      },
    ],
  };

  return (
    <ChartCard title="PRO / symptom radar" subtitle="Patient-reported outcomes · ECharts" height={height}>
      <ReactECharts option={option} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'svg' }} />
    </ChartCard>
  );
}

export interface UtilizationGaugeChartProps {
  height?: number;
  value?: number;
  title?: string;
  subtitle?: string;
  label?: string;
}

export function UtilizationGaugeChart({
  height = 280,
  value = 78,
  title = 'Clinic utilization',
  subtitle = 'Rooms in use · ECharts gauge',
  label = 'Room utilization',
}: UtilizationGaugeChartProps) {
  const animate = !usePrefersReducedMotion();
  const chartColors = useResolvedChartColors();
  const option = {
    animation: animate,
    series: [
      {
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        progress: { show: true, roundCap: true, width: 14, itemStyle: { color: chartColors.primary } },
        axisLine: { roundCap: true, lineStyle: { width: 14, color: [[1, chartColors.grid]] } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        pointer: { show: false },
        detail: {
          valueAnimation: true,
          fontSize: 44,
          fontWeight: 650,
          fontFamily: chartColors.fontDisplay,
          color: chartColors.primary,
          offsetCenter: [0, '10%'],
          formatter: '{value}%',
        },
        data: [{ value, name: label }],
        title: {
          offsetCenter: [0, '38%'],
          fontSize: 13,
          fontWeight: 500,
          fontFamily: chartColors.fontBody,
          color: chartColors.text,
        },
      },
    ],
  };

  return (
    <ChartCard title={title} subtitle={subtitle} height={height}>
      <ReactECharts option={option} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'svg' }} />
    </ChartCard>
  );
}

export interface LabTrendChartProps {
  height?: number;
}

export function LabTrendChart({ height = 280 }: LabTrendChartProps) {
  const animate = !usePrefersReducedMotion();
  const chartColors = useResolvedChartColors();
  const axisLabel = { color: chartColors.text, fontFamily: chartColors.fontBody, fontWeight: 500, fontSize: 12 };
  const option = {
    animation: animate,
    color: [chartColors.warning, chartColors.text],
    textStyle: { fontFamily: chartColors.fontBody },
    tooltip: {
      trigger: 'axis',
      backgroundColor: chartColors.ink,
      borderWidth: 0,
      padding: [8, 12],
      textStyle: { color: chartColors.inkText, fontFamily: chartColors.fontBody, fontSize: 13 },
      extraCssText: 'border-radius: 10px; box-shadow: var(--cc-shadow-lg);',
    },
    legend: {
      bottom: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: chartColors.text, fontFamily: chartColors.fontBody, fontWeight: 500, fontSize: 12 },
    },
    grid: { left: 40, right: 16, top: 24, bottom: 48 },
    xAxis: {
      type: 'category',
      data: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      axisLine: { lineStyle: { color: chartColors.grid } },
      axisTick: { show: false },
      axisLabel,
    },
    yAxis: {
      type: 'value',
      name: 'A1c %',
      nameTextStyle: axisLabel,
      axisLabel,
      axisLine: { show: false },
      splitLine: { lineStyle: { color: chartColors.grid } },
    },
    series: [
      {
        name: 'HbA1c',
        type: 'line',
        smooth: true,
        symbol: 'rect',
        symbolSize: 7,
        lineStyle: { width: 3 },
        data: [7.8, 7.5, 7.2, 7.0, 6.8, 6.5],
      },
      {
        name: 'Target',
        type: 'line',
        symbol: 'none',
        lineStyle: { type: 'dashed', width: 1.5 },
        data: [7, 7, 7, 7, 7, 7],
      },
    ],
  };

  return (
    <ChartCard title="Lab trend (HbA1c)" subtitle="Longitudinal clinical plot · ECharts" height={height}>
      <ReactECharts option={option} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'svg' }} />
    </ChartCard>
  );
}
