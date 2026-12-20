import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { usePressScale } from '../../motion/Motion';
import { colors, radius, shadow, space } from '../../tokens/tokens';
import type { CareArea } from '../AreaSign/AreaSign';
import { CARE_AREAS } from '../AreaSign/AreaSign';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardTone = 'default' | 'warning' | 'success' | 'primary';

export interface CardProps {
  padding?: CardPadding;
  /** Raised: a deeper soft shadow, for the one card that should lead. */
  elevated?: boolean;
  /** Fills the card with a soft status tint. */
  tone?: CardTone;
  /** Fills the card with an area of care's soft hue (e.g. billing for a balance). */
  area?: CareArea;
  /** Corner size: lg (14) for cards, xl (20) for hero panels. */
  rounded?: 'lg' | 'xl';
  /** Space between direct children. */
  gap?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

const paddingFor: Record<CardPadding, number> = { none: 0, sm: space[3], md: space[4], lg: space[5] };
const toneBg: Record<Exclude<CardTone, 'default'>, string> = {
  warning: colors.warningSubtle,
  success: colors.successSubtle,
  primary: colors.primarySubtle,
};

/** A white rounded surface with a hairline and a soft shadow. Pressable cards settle to 0.98 on press. */
export function Card({
  padding = 'md',
  elevated,
  tone = 'default',
  area,
  rounded = 'lg',
  gap,
  onPress,
  accessibilityLabel,
  style,
  children,
}: CardProps) {
  const tint = area ? CARE_AREAS[area].fill : tone !== 'default' ? toneBg[tone] : undefined;
  const press = usePressScale(0.98);
  const r = radius[rounded];
  // The outer view draws the surface and shadow (iOS drops shadows on clipped
  // views); the inner view clips content to the corners and holds the padding.
  const surface = [
    styles.card,
    { borderRadius: r },
    tint && { backgroundColor: tint, borderColor: 'transparent' },
    elevated ? shadow.md : tint ? null : shadow.sm,
  ];
  const inner = [styles.clip, { borderRadius: r, padding: paddingFor[padding], gap }];
  if (!onPress)
    return (
      <View style={[surface, style]}>
        <View style={inner}>{children}</View>
      </View>
    );
  return (
    <Animated.View style={[style, press.style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={press.handlers.onPressIn}
        onPressOut={press.handlers.onPressOut}
        android_ripple={Platform.OS === 'android' ? { color: 'rgba(15,26,23,0.06)', foreground: true } : undefined}
        style={({ pressed }) => [surface, pressed && Platform.OS === 'ios' && !tint && styles.pressed]}
      >
        <View style={inner}>{children}</View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  clip: { overflow: 'hidden' },
  pressed: { backgroundColor: colors.bgMuted },
});
