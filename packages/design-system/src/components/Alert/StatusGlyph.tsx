/** Status pictograms on the same 24px grid and 2px stroke as the area pictograms. Decorative. */
export type StatusTone = 'info' | 'success' | 'warning' | 'error';

const PATHS: Record<StatusTone, string> = {
  info: 'M12 10.5V17M12 7v.5',
  success: 'M5.5 12.5l4.2 4.2 8.8-9.2',
  warning: 'M12 6.5v6.5M12 16.5v.5',
  error: 'M7 7l10 10M17 7L7 17',
};

export function StatusGlyph({ tone, size = 20 }: { tone: StatusTone; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[tone]} />
    </svg>
  );
}

export function CloseGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
