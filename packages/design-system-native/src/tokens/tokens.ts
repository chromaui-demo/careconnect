import type { TextStyle } from 'react-native';
import { colors, fontSize, space, radius, easing } from '@careconnect/design-tokens';
export { colors, fontSize, space, radius };

/**
 * Font families, one per loaded face. React Native picks a custom font by family
 * name, not by fontWeight, so each weight is its own family. The app loads these
 * names with expo-font (apps/portal-mobile/src/lib/fonts.ts); until they load,
 * the platform falls back to its system face.
 *
 * Figtree carries everything people read, headlines included. Geist Mono is
 * only for identifiers (MRN, confirmation and claim numbers).
 */
export const fontFamily = {
  body: 'Figtree_400Regular',
  bodyMedium: 'Figtree_500Medium',
  bodySemibold: 'Figtree_600SemiBold',
  bodyBold: 'Figtree_700Bold',
  mono: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
} as const;

export type FontWeightName = 'regular' | 'medium' | 'semibold' | 'bold';

const bodyByWeight: Record<FontWeightName, string> = {
  regular: fontFamily.body,
  medium: fontFamily.bodyMedium,
  semibold: fontFamily.bodySemibold,
  bold: fontFamily.bodyBold,
};

/** The Figtree family for a weight, accepting CSS-style numeric weights too (650 rounds to 600). */
export function bodyFont(weight: FontWeightName | TextStyle['fontWeight'] = 'regular'): string {
  if (typeof weight === 'string' && weight in bodyByWeight) return bodyByWeight[weight as FontWeightName];
  const n = Number(weight === 'bold' ? 700 : weight === 'normal' ? 400 : weight);
  if (n >= 700) return fontFamily.bodyBold;
  if (n >= 600) return fontFamily.bodySemibold;
  if (n >= 500) return fontFamily.bodyMedium;
  return fontFamily.body;
}

/** Tracking as a fraction of the size, rounded for the native renderer. */
const track = (size: number, em: number) => Math.round(size * em * 100) / 100;

/**
 * A sentence-case headline: Figtree semibold, tight tracking (-0.02em) and a
 * ~1.12 line height, like the web `h1`-`h3`.
 */
export function headline(size: number): TextStyle {
  return {
    fontFamily: fontFamily.bodySemibold,
    fontSize: size,
    lineHeight: Math.round(size * 1.12),
    letterSpacing: track(size, size >= 24 ? -0.025 : -0.015),
  };
}

/**
 * A small sentence-case label (field names, section and meta labels): Figtree
 * medium. Pair with `colors.textSecondary` on light ground. The old name is
 * kept so call sites read the same; there is no uppercase sign voice any more.
 */
export function signLabel(size: number, bold = false): TextStyle {
  return {
    fontFamily: bold ? fontFamily.bodySemibold : fontFamily.bodyMedium,
    fontSize: size,
    lineHeight: Math.round(size * 1.35),
  };
}

/** Large figures (times, dates, amounts): Figtree semibold, tabular numerals so digits don't jitter. */
export function figure(size: number): TextStyle {
  return {
    fontFamily: fontFamily.bodySemibold,
    fontSize: size,
    lineHeight: Math.round(size * 1.1),
    letterSpacing: track(size, -0.025),
    fontVariant: ['tabular-nums'],
  };
}

/** An identifier (MRN, confirmation number): Geist Mono, small and muted by default. */
export function mono(size = 13): TextStyle {
  return { fontFamily: fontFamily.mono, fontSize: size, lineHeight: Math.round(size * 1.4) };
}

/**
 * Approximations of --cc-shadow-sm / -md / -lg: soft, offset, tinted with the
 * ink (#0F1A17) rather than black. iOS reads the shadow props; Android uses
 * elevation.
 */
const shadowInk = colors.text;
export const shadow = {
  sm: {
    shadowColor: shadowInk,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  md: {
    shadowColor: shadowInk,
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  lg: {
    shadowColor: shadowInk,
    shadowOpacity: 0.16,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 18 },
    elevation: 10,
  },
} as const;

/**
 * Motion timings (ms), matching --cc-duration-fast / -base / -slow. `stagger`
 * is the gap between items entering in sequence. Ease is the shared ease-out
 * token (--cc-ease-out), read from the generated design tokens.
 */
export const duration = { fast: 150, base: 240, slow: 480, stagger: 50 } as const;
export const easeOutBezier = easing.easeOut;

/** Minimum touch target (iOS 44pt; Android asks 48dp, met by hitSlop or the 48 tall primary sizes). */
export const minTouch = 44;

export const tokens = { colors, fontSize, space, radius, shadow, fontFamily, duration } as const;
