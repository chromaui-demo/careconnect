import clsx from 'clsx';
import type { HTMLAttributes } from 'react';
import './AreaSign.css';

/** The areas of care. Each owns a service hue and pictogram across every CareConnect surface. */
export type CareArea = 'frontdesk' | 'clinical' | 'labs' | 'billing' | 'messages';

export const CARE_AREAS: Record<CareArea, { label: string }> = {
  frontdesk: { label: 'Front desk' },
  clinical: { label: 'Clinical' },
  labs: { label: 'Labs & results' },
  billing: { label: 'Billing' },
  messages: { label: 'Messages' },
};

/** Pictograms drawn on a 24px grid with a 2px stroke and round caps and joins. */
const PICTOGRAMS: Record<CareArea | 'arrow', string> = {
  frontdesk: 'M4 20v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  clinical: 'M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6v-6Z',
  labs: 'M9 3h6M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.6L14 9.5V3M7 15h10',
  billing: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6M9 16h3',
  messages:
    'M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-4.5 3.5V17H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8.5 9.5h7M8.5 12.5h4',
  arrow: 'M4 12h15M13 6l6 6-6 6',
};

export interface AreaPictogramProps {
  area: CareArea | 'arrow';
  size?: number;
  className?: string;
}

/** A single pictogram, decorative by default: pair it with visible text. */
export function AreaPictogram({ area, size = 20, className }: AreaPictogramProps) {
  return (
    <svg
      className={clsx('cc-area-pictogram', className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PICTOGRAMS[area]} />
    </svg>
  );
}

export interface AreaSignProps extends HTMLAttributes<HTMLSpanElement> {
  area: CareArea;
  /** plate: a soft rounded hue tile with the pictogram only. tag: the tile plus the area name. */
  variant?: 'plate' | 'tag';
  size?: 'sm' | 'md' | 'lg';
  /** Overrides the area name shown by the tag variant. */
  label?: string;
}

/** The mark for one area of care: its hue tile and pictogram, optionally with its name. */
export function AreaSign({ area, variant = 'plate', size = 'md', label, className, ...props }: AreaSignProps) {
  const name = label ?? CARE_AREAS[area].label;
  const px = size === 'sm' ? 14 : size === 'lg' ? 22 : 18;
  return (
    <span
      className={clsx(
        'cc-area-sign',
        `cc-area-sign--${area}`,
        `cc-area-sign--${variant}`,
        `cc-area-sign--${size}`,
        className,
      )}
      {...(variant === 'plate' ? { role: 'img', 'aria-label': name } : {})}
      {...props}
    >
      <span className="cc-area-sign__plate">
        <AreaPictogram area={area} size={px} />
      </span>
      {variant === 'tag' && <span className="cc-area-sign__label">{name}</span>}
    </span>
  );
}
