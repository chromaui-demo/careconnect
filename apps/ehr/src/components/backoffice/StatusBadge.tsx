import { Badge, type BadgeVariant } from '@careconnect/design-system';
import { sentenceCase } from './format';

/**
 * One status vocabulary for the back office: neutral for work not started,
 * info for in flight, success for done, warning for needs attention, error for
 * rejected or denied. Labels are sentence case.
 */
const VARIANTS: Record<string, BadgeVariant> = {
  draft: 'default',
  ready: 'info',
  submitted: 'info',
  paid: 'success',
  rejected: 'error',
  denied: 'error',
  matched: 'success',
  unmatched: 'warning',
  posted: 'success',
  sent: 'success',
  queued: 'info',
  failed: 'error',
  ordered: 'info',
  'in-progress': 'info',
  resulted: 'success',
  completed: 'success',
  cancelled: 'default',
  inbox: 'warning',
};

const LABELS: Record<string, string> = {
  unmatched: 'Needs match',
  inbox: 'Needs match',
};

export function statusVariant(status: string): BadgeVariant {
  return VARIANTS[status] ?? 'default';
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge variant={statusVariant(status)}>{label ?? LABELS[status] ?? sentenceCase(status)}</Badge>;
}

/** H / L result flag, spelled out for screen readers. */
export function ResultFlag({ flag }: { flag: 'H' | 'L' | 'N' | null | undefined }) {
  if (flag === 'H')
    return (
      <Badge variant="error" title="Above reference range">
        <span aria-hidden>H</span>
        <span className="cc-visually-hidden">High</span>
      </Badge>
    );
  if (flag === 'L')
    return (
      <Badge variant="warning" title="Below reference range">
        <span aria-hidden>L</span>
        <span className="cc-visually-hidden">Low</span>
      </Badge>
    );
  return null;
}
