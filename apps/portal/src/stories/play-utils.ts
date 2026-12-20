import { expect, waitFor } from 'storybook/test';

/**
 * Waits until every finite animation under `root` has finished, so play functions assert on the
 * resting frame instead of an entrance still at opacity 0 (`.cc-rise`, `portal-rise`). Infinite
 * animations (live dots, shimmer) never finish and are ignored; animations paused by Chromatic or
 * collapsed by reduced motion are not "running" and pass straight through.
 */
export const settled = (root: HTMLElement, timeout = 5000) =>
  waitFor(
    () =>
      expect(
        root
          .getAnimations({ subtree: true })
          .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity),
      ).toHaveLength(0),
    { timeout },
  );
