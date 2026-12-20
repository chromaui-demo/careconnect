import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { usePressScale } from '../../motion/Motion';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily, fontSize, radius, space } from '../../tokens/tokens';
import { Spinner } from '../Spinner/Spinner';

/**
 * primary: evergreen pill, the one main action.
 * secondary: white pill with a hairline.
 * ink: near-black pill, a strong secondary action (e.g. "Pay now").
 * accent: coral tint, for billing.
 * ghost: text only.
 * danger: destructive.
 * mint / outlineInverse: the pair used on the evergreen hero panel.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ink' | 'accent' | 'ghost' | 'danger' | 'mint' | 'outlineInverse';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  children: string;
}

interface Palette {
  bg: string;
  pressed: string;
  fg: string;
  border: string;
  ripple: string;
}

const palette: Record<ButtonVariant, Palette> = {
  primary: {
    bg: colors.primary,
    pressed: colors.primaryDark,
    fg: colors.textInverse,
    border: colors.primary,
    ripple: 'rgba(255,255,255,0.18)',
  },
  secondary: {
    bg: colors.bgElevated,
    pressed: colors.bgMuted,
    fg: colors.text,
    border: colors.borderStrong,
    ripple: 'rgba(15,26,23,0.08)',
  },
  ink: {
    bg: colors.sign,
    pressed: colors.signRaised,
    fg: colors.signText,
    border: colors.sign,
    ripple: 'rgba(255,255,255,0.16)',
  },
  accent: {
    bg: colors.areaBilling,
    pressed: colors.accentSubtle,
    fg: colors.areaBillingInk,
    border: colors.areaBilling,
    ripple: 'rgba(154,52,18,0.12)',
  },
  ghost: {
    bg: 'transparent',
    pressed: colors.primarySubtle,
    fg: colors.primaryText,
    border: 'transparent',
    ripple: 'rgba(14,77,60,0.12)',
  },
  danger: {
    bg: colors.error,
    pressed: colors.errorText,
    fg: colors.textInverse,
    border: colors.error,
    ripple: 'rgba(255,255,255,0.18)',
  },
  mint: {
    bg: colors.areaFrontdesk,
    pressed: colors.primarySubtle,
    fg: colors.primary,
    border: colors.areaFrontdesk,
    ripple: 'rgba(14,77,60,0.14)',
  },
  outlineInverse: {
    bg: 'transparent',
    pressed: 'rgba(255,255,255,0.12)',
    fg: colors.textInverse,
    border: 'rgba(255,255,255,0.55)',
    ripple: 'rgba(255,255,255,0.16)',
  },
};

// Heights are minimums so large text grows the button instead of clipping it.
// sm stays a 44pt touch target through hitSlop.
const heights: Record<ButtonSize, number> = { sm: 36, md: 44, lg: 52 };

/** A pill button. Settles to 0.97 scale on press and springs back (still when motion is off). */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  fullWidth,
  icon,
  style,
  children,
  onPressIn,
  onPressOut,
  ...props
}: ButtonProps) {
  const p = palette[variant];
  const inactive = disabled || loading;
  const disabledLook = disabled && !loading;
  const press = usePressScale();
  const flat = StyleSheet.flatten(style) ?? {};
  return (
    <Animated.View style={[styles.outer, fullWidth && styles.fullWidth, flat, press.style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !!inactive, busy: loading }}
        disabled={inactive}
        hitSlop={size === 'sm' ? 4 : undefined}
        android_ripple={Platform.OS === 'android' ? { color: p.ripple, foreground: true } : undefined}
        onPressIn={(e: GestureResponderEvent) => {
          press.handlers.onPressIn();
          onPressIn?.(e);
        }}
        onPressOut={(e: GestureResponderEvent) => {
          press.handlers.onPressOut();
          onPressOut?.(e);
        }}
        {...props}
        style={({ pressed }) => [
          styles.base,
          { minHeight: heights[size] },
          size === 'sm' ? styles.padSm : size === 'lg' ? styles.padLg : styles.padMd,
          {
            backgroundColor: pressed && Platform.OS === 'ios' ? p.pressed : p.bg,
            borderColor: p.border,
          },
          disabledLook && (variant === 'ghost' ? styles.ghostDisabled : styles.disabled),
          loading && styles.busy,
        ]}
      >
        {() => {
          const fg = disabledLook ? colors.textMuted : p.fg;
          return (
            <View style={styles.content}>
              {loading ? <Spinner size="sm" color={fg} /> : icon}
              <Text
                style={[styles.label, size === 'sm' && styles.labelSm, size === 'lg' && styles.labelLg, { color: fg }]}
              >
                {children}
              </Text>
            </View>
          );
        }}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: { alignSelf: 'flex-start' },
  base: {
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  padSm: { paddingHorizontal: space[4], paddingVertical: space[1] },
  padMd: { paddingHorizontal: space[5], paddingVertical: space[2] },
  padLg: { paddingHorizontal: space[6], paddingVertical: space[3] },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { backgroundColor: colors.bgMuted, borderColor: colors.bgMuted },
  ghostDisabled: { backgroundColor: 'transparent', borderColor: 'transparent' },
  busy: { opacity: 0.85 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], flexShrink: 1 },
  label: {
    fontFamily: fontFamily.bodySemibold,
    fontSize: fontSize.sm + 1,
    lineHeight: 20,
    textAlign: 'center',
    flexShrink: 1,
  },
  labelSm: { fontSize: fontSize.sm, lineHeight: 18 },
  labelLg: { fontSize: fontSize.base, lineHeight: 22 },
});
