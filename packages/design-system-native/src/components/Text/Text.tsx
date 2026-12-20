import type { ReactNode } from 'react';
import { StyleSheet, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { ScaledText as RNText } from '../../text/FontScale';
import { bodyFont, colors, figure, fontFamily, fontSize, headline, mono, signLabel } from '../../tokens/tokens';

/**
 * All Figtree, all sentence case.
 * display / title / heading: semibold headlines with tight tracking (32 / 26 / 18).
 * body / caption: regular reading text (16 / 14).
 * label: 13px medium, for field names, section and meta labels (pair with tone="secondary").
 * sign: 16px semibold emphasis, e.g. a time or a short statement inside a card.
 * figure: large semibold tabular numerals for times, dates and amounts.
 * mono: Geist Mono, only for identifiers such as a confirmation number.
 */
export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'caption' | 'label' | 'sign' | 'figure' | 'mono';
export type TextTone =
  'default' | 'secondary' | 'muted' | 'inverse' | 'primary' | 'error' | 'success' | 'sign' | 'signMuted';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  tone?: TextTone;
  /** Picks the matching Figtree face (custom fonts select weight by family, not fontWeight). */
  weight?: TextStyle['fontWeight'];
  align?: TextStyle['textAlign'];
  children: ReactNode;
}

const toneColor: Record<TextTone, string> = {
  default: colors.text,
  secondary: colors.textSecondary,
  muted: colors.textMuted,
  inverse: colors.textInverse,
  primary: colors.primaryText,
  error: colors.errorText,
  success: colors.successText,
  sign: colors.signText,
  signMuted: colors.signMuted,
};

const HEADER_VARIANTS: TextVariant[] = ['display', 'title', 'heading'];

export function Text({ variant = 'body', tone = 'default', weight, align, style, children, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      accessibilityRole={HEADER_VARIANTS.includes(variant) ? 'header' : props.accessibilityRole}
      style={[
        styles[variant],
        { color: variant === 'mono' && tone === 'default' ? colors.textMuted : toneColor[tone] },
        weight && variant !== 'mono' ? { fontFamily: bodyFont(weight) } : undefined,
        align && { textAlign: align },
        style,
      ]}
    >
      {children}
    </RNText>
  );
}

const styles = StyleSheet.create({
  display: headline(fontSize['3xl']),
  title: headline(26),
  heading: { ...headline(fontSize.lg), lineHeight: 24 },
  body: { fontFamily: fontFamily.body, fontSize: fontSize.base, lineHeight: 24 },
  caption: { fontFamily: fontFamily.body, fontSize: fontSize.sm, lineHeight: 20 },
  label: { ...signLabel(13), lineHeight: 18 },
  sign: { fontFamily: fontFamily.bodySemibold, fontSize: fontSize.base, lineHeight: 22 },
  figure: figure(fontSize['4xl']),
  mono: mono(13),
});
