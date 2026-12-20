import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, Text as RNText, useWindowDimensions, type TextProps } from 'react-native';

const FontScaleContext = createContext<number | undefined>(undefined);

export interface FontScaleProviderProps {
  /**
   * Render design-system text as if the OS text size were this multiple
   * (e.g. 2 for the largest accessibility sizes). For stories and screenshots:
   * the simulator's own text-size setting still applies when this is unset.
   */
  scale: number;
  children: ReactNode;
}

/** Simulates Dynamic Type / Android font scale for everything rendered with design-system text. */
export function FontScaleProvider({ scale, children }: FontScaleProviderProps) {
  return <FontScaleContext.Provider value={scale}>{children}</FontScaleContext.Provider>;
}

/** The effective text scale: a FontScaleProvider override, else the OS setting. */
export function useFontScale(): number {
  const override = useContext(FontScaleContext);
  const { fontScale } = useWindowDimensions();
  return override ?? fontScale;
}

/**
 * True at accessibility text sizes, where side-by-side layouts should stack.
 * 1.35 is roughly iOS "AX1" and Android's largest standard font size.
 */
export function useLargeText(threshold = 1.35): boolean {
  return useFontScale() >= threshold;
}

/**
 * React Native Text that honours a FontScaleProvider override. Without an
 * override it is plain Text, so the OS font scale applies as usual.
 */
export function ScaledText({ style, maxFontSizeMultiplier, ...props }: TextProps) {
  const override = useContext(FontScaleContext);
  if (override === undefined) return <RNText {...props} style={style} maxFontSizeMultiplier={maxFontSizeMultiplier} />;
  const cap = maxFontSizeMultiplier && maxFontSizeMultiplier >= 1 ? maxFontSizeMultiplier : Infinity;
  const s = Math.min(override, cap);
  const flat = StyleSheet.flatten(style) ?? {};
  const size = flat.fontSize ?? 14;
  return (
    <RNText
      {...props}
      allowFontScaling={false}
      style={[
        flat,
        {
          fontSize: size * s,
          lineHeight: flat.lineHeight ? flat.lineHeight * s : undefined,
          letterSpacing: flat.letterSpacing ? flat.letterSpacing * s : undefined,
        },
      ]}
    />
  );
}
