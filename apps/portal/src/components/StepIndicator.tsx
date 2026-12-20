import clsx from 'clsx';
import { PortalIcon } from './PortalIcon';
import '../styles/shared.css';
import './StepIndicator.css';

export const BOOKING_STEPS = ['Visit', 'Time', 'Your details', 'Review'] as const;

/**
 * Booking progress as a slim rounded track: numbered circles joined by a line that fills as the
 * patient moves on. Done steps are mint with a check, the current step is evergreen, steps still
 * ahead are neutral.
 */
export function StepIndicator({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <nav
      className="portal-route"
      aria-label="Booking progress"
      style={{ ['--progress' as string]: (step - 1) / (BOOKING_STEPS.length - 1) }}
    >
      <p className="portal-sr-only">
        Step {step} of {BOOKING_STEPS.length}: {BOOKING_STEPS[step - 1]}
      </p>
      <ol className="portal-route__list">
        {BOOKING_STEPS.map((name, i) => {
          const s = i + 1;
          const state = s < step ? 'done' : s === step ? 'current' : 'ahead';
          return (
            <li
              key={name}
              className={clsx('portal-route__stop', `portal-route__stop--${state}`)}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span className="portal-route__plate" aria-hidden>
                {state === 'done' ? <PortalIcon name="check" className="portal-route__check" /> : s}
              </span>
              <span className="portal-route__name">
                {name}
                {state === 'done' && <span className="portal-sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
