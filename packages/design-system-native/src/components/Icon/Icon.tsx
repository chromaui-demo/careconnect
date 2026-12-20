import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../tokens/tokens';

/**
 * Interface icons drawn for CareConnect on the same 24px grid, 2px stroke and
 * round caps and joins as the area pictograms, so tabs, rows and alerts read
 * as one family. Decorative: pair each icon with visible text or a label.
 */
const PATHS = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v10h5v-6h3v6h5V10',
  calendar: 'M4 6h16v15H4V6ZM4 10.5h16M8 3v4.5M16 3v4.5',
  visits: 'M8 3.5h8v3H8v-3ZM6.5 5H4.5v16h15V5h-2M8 11h8M8 15h5',
  message: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  video: 'M3 7h12v10H3V7ZM15 10.5 21 7.5v9l-6-3',
  clinic: 'M4 21V7h10v14M14 11h6v10M2 21h20M7.5 10.5h3M9 9v3M7.5 15h3M7.5 18h3',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 2',
  pin: 'M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  person: 'M4 20v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  check: 'M4.5 12.5 9.5 17.5 19.5 6.5',
  todo: 'M5 5h14v14H5V5Z',
  chevron: 'M9 5l7 7-7 7',
  arrow: 'M4 12h15M13 6l6 6-6 6',
  inbox: 'M3 13.5h5l1.5 3h5l1.5-3h5M3 13.5 6 4.5h12l3 9V20H3v-6.5Z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 10.5V17M12 7v.5',
  warning: 'M12 3.5 2.5 20h19L12 3.5ZM12 10v5M12 17v.5',
  error: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 9l6 6M15 9l-6 6',
  plus: 'M12 5v14M5 12h14',
  signOut: 'M14 4h6v16h-6M10 8l-4 4 4 4M6 12h10',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7l-6 6ZM7 10l7 7',
  wallet: 'M4 7h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7Zm0 0V6a2 2 0 0 1 2-2h10M16 13.5h.5',
  chevronLeft: 'M15 5l-7 7 7 7',
} as const;

export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorValue;
  strokeWidth?: number;
}

export function Icon({ name, size = 20, color = colors.text, strokeWidth = 2 }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={PATHS[name]} />
    </Svg>
  );
}
