import clsx from 'clsx';
import './Initials.css';

const HUES = ['frontdesk', 'clinical', 'labs', 'billing', 'messages'] as const;
export type InitialsHue = (typeof HUES)[number];

/** A stable hue for a person, so the same patient keeps the same tint on every screen. */
export function hueFor(key: string): InitialsHue {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  return HUES[Math.abs(hash) % HUES.length];
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export interface InitialsProps {
  name: string;
  /** Keys the hue; defaults to the name. Pass the patient id so renamed records keep their tint. */
  hueKey?: string;
  /** A photo replaces the initials. */
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Circular avatar: a photo, or initials in an area hue's deep ink on its soft tint. Decorative. */
export function Initials({ name, hueKey, src, size = 'md', className }: InitialsProps) {
  const classes = clsx('ehr-initials', `ehr-initials--${size}`, `ehr-initials--${hueFor(hueKey ?? name)}`, className);
  if (src) return <img className={classes} src={src} alt="" />;
  return (
    <span className={classes} aria-hidden>
      {initialsOf(name)}
    </span>
  );
}
