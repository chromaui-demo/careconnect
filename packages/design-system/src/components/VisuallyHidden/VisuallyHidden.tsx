import clsx from 'clsx';
import type { HTMLAttributes } from 'react';

/** Text that screen readers announce but that takes no visual space, e.g. an icon-only column header. */
export function VisuallyHidden({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={clsx('cc-visually-hidden', className)} {...props} />;
}
