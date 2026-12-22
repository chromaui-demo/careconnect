import isChromatic from 'chromatic/isChromatic';
import MockDate from 'mockdate';

/**
 * Returns a `beforeEach` for the Live Clock stories, following Chromatic's guidance for
 * time-dependent UI: fix `Date` with mockdate, and only where snapshots are taken. In Storybook
 * the story keeps the real clock; in Chromatic's capture browser every `Date` reads `at`, so the
 * snapshot is the same on every build. The returned cleanup restores the real clock before the
 * next story.
 */
export function freezeClockInChromatic(at: Date | string) {
  return (): (() => void) | undefined => {
    if (!isChromatic()) return undefined;
    MockDate.set(at);
    return () => MockDate.reset();
  };
}
