import isChromatic from 'chromatic/isChromatic';
import MockDate from 'mockdate';
import { STORY_NOW } from './stories';

/**
 * `beforeEach` for the Live Clock stories, following Chromatic's guidance for
 * time-dependent UI: fix `Date` with mockdate, and only where snapshots are
 * taken. In Storybook the story keeps the real clock; in Chromatic's capture
 * browser every `Date` reads STORY_NOW, so the snapshot is the same on every
 * build. The returned cleanup restores the real clock before the next story.
 */
export function freezeClockInChromatic(): (() => void) | undefined {
  if (!isChromatic()) return undefined;
  MockDate.set(STORY_NOW);
  return () => MockDate.reset();
}
