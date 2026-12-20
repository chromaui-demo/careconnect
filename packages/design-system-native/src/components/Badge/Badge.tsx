import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LiveDot } from '../../motion/Motion';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily, fontSize, radius, space } from '../../tokens/tokens';
import type { BadgeVariant } from './status';

export type { BadgeVariant } from './status';
export { appointmentStatusBadge, formatStatusLabel } from './status';

export interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
  children: string | number;
}

// Same roles as packages/design-system/src/components/Badge/Badge.css: a soft
// pill on a tint, deep ink text. In office pulses a live dot.
const palette: Record<BadgeVariant, { bg: string; fg: string }> = {
  default: { bg: colors.bgMuted, fg: colors.textSecondary },
  success: { bg: colors.successSubtle, fg: colors.successText },
  completed: { bg: colors.successSubtle, fg: colors.successText },
  warning: { bg: colors.warningSubtle, fg: colors.warningText },
  prebooked: { bg: colors.primarySubtle, fg: colors.primaryText },
  error: { bg: colors.errorSubtle, fg: colors.errorText },
  cancelled: { bg: colors.bgMuted, fg: colors.textSecondary },
  info: { bg: colors.infoSubtle, fg: colors.infoText },
  'in-office': { bg: colors.areaClinical, fg: colors.areaClinicalInk },
};

export function Badge({ variant = 'default', dot, style, children }: BadgeProps) {
  const p = palette[variant];
  return (
    <View style={[styles.badge, { backgroundColor: p.bg }, style]}>
      {dot ? (
        variant === 'in-office' ? (
          <LiveDot color={p.fg} size={6} />
        ) : (
          <View style={[styles.dot, { backgroundColor: p.fg }]} />
        )
      ) : null}
      <Text style={[styles.label, { color: p.fg }]} maxFontSizeMultiplier={1.8}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[1] + 2,
    minHeight: 24,
    paddingHorizontal: space[2] + 2,
    borderRadius: radius.full,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.xs + 1, lineHeight: 18 },
});
