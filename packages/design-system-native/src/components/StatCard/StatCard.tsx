import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, figure, radius, shadow, signLabel, space } from '../../tokens/tokens';
import { CARE_AREAS, type CareArea } from '../AreaSign/AreaSign';

export interface StatCardProps {
  label: string;
  value: string | number;
  /** Fills the card with an area of care's soft hue (value in its ink), or `alert` for the coral error tint. */
  area?: CareArea | 'alert';
  style?: StyleProp<ViewStyle>;
}

export function StatCard({ label, value, area, style }: StatCardProps) {
  const tint =
    area === 'alert'
      ? { bg: colors.errorSubtle, ink: colors.errorText }
      : area
        ? { bg: CARE_AREAS[area].fill, ink: CARE_AREAS[area].ink }
        : undefined;
  return (
    <View
      style={[styles.card, tint ? { backgroundColor: tint.bg, borderColor: 'transparent' } : shadow.sm, style]}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={[styles.value, tint && { color: tint.ink }]}>{value}</Text>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 88,
    padding: space[4],
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 2,
  },
  label: { ...signLabel(13), color: colors.textSecondary },
  value: { ...figure(32), color: colors.text },
});
