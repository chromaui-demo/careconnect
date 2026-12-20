import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { StatCard } from './StatCard';

test('renders StatCard with sparkline', () => {
  const { container } = render(
    <StatCard
      label="Patients in queue"
      value={14}
      delta="+3 vs yesterday"
      deltaTrend="up"
      sparkline={[9, 11, 10, 12, 13, 11, 14]}
      sparklineLabel="Patients in queue over the last 7 days"
    />,
  );

  expect(container).toMatchSnapshot();
});

test('renders StatCard with only the required props', () => {
  const { container } = render(<StatCard label="Patients seen" value={128} />);

  expect(container).toMatchSnapshot();
});
