import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/**
 * Chromatic captures a single frame. Recharts and ECharts animate in JavaScript, which Chromatic
 * cannot pause the way it pauses CSS animations, so a snapshot could land mid-draw. Inside
 * Chromatic (its user agent, or `?chromatic=true` for local checks) charts draw their final state.
 */
function isVisualTest() {
  if (typeof window === 'undefined') return false;
  return /Chromatic/.test(window.navigator.userAgent) || /[?&]chromatic=true/.test(window.location.search);
}

function getSnapshot() {
  if (isVisualTest()) return true;
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(QUERY).matches;
}

/**
 * Whether the user asked the OS to reduce motion. The charts draw straight to
 * their final state when it does: Recharts and ECharts animate in JavaScript,
 * which the `prefers-reduced-motion` rule in global.css cannot reach.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
