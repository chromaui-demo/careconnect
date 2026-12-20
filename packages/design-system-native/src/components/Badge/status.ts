export type BadgeVariant =
  'default' | 'success' | 'warning' | 'error' | 'info' | 'prebooked' | 'in-office' | 'completed' | 'cancelled';

/** Maps an appointment status to its badge variant (same as the web design system). */
export function appointmentStatusBadge(status: string): BadgeVariant {
  const map: Record<string, BadgeVariant> = {
    prebooked: 'prebooked',
    'in-office': 'in-office',
    completed: 'completed',
    cancelled: 'cancelled',
  };
  return map[status] ?? 'default';
}

/** `in-office` → `In office` (sentence case, like every label in CareConnect). */
export function formatStatusLabel(status: string): string {
  const words = status
    .split(/[-_\s]+/)
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
