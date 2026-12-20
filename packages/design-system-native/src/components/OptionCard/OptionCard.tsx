import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { usePressScale } from '../../motion/Motion';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily, fontSize, radius, shadow, space } from '../../tokens/tokens';
import { ICON_NAMES, Icon, type IconName } from '../Icon/Icon';

export interface OptionCardProps {
  title: string;
  description?: string;
  /** An icon name from the CareConnect set, or an element such as an AreaSign plate. */
  icon?: IconName | ReactNode;
  selected?: boolean;
  /** `radio` for a choice in a group; `button` for navigation tiles. */
  role?: 'button' | 'radio';
  /** Trailing content for navigation tiles, e.g. a count badge. */
  trailing?: ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

function Leading({ icon, selected }: { icon: IconName | ReactNode; selected?: boolean }) {
  if (typeof icon !== 'string') return <>{icon}</>;
  if (!ICON_NAMES.includes(icon as IconName)) return null;
  return (
    <View style={[styles.iconPlate, selected && styles.iconPlateOn]}>
      <Icon name={icon as IconName} size={22} color={selected ? colors.textInverse : colors.primary} />
    </View>
  );
}

export function OptionCard({
  title,
  description,
  icon,
  selected,
  role = 'button',
  trailing,
  onPress,
  style,
}: OptionCardProps) {
  const press = usePressScale(0.98);
  return (
    <Animated.View style={[style, press.style]}>
      <Pressable
        accessibilityRole={role}
        accessibilityState={role === 'radio' ? { checked: !!selected } : undefined}
        accessibilityLabel={description ? `${title}. ${description}` : title}
        onPress={onPress}
        onPressIn={press.handlers.onPressIn}
        onPressOut={press.handlers.onPressOut}
        android_ripple={Platform.OS === 'android' ? { color: 'rgba(15,26,23,0.06)', foreground: true } : undefined}
        style={({ pressed }) => [
          styles.card,
          selected && styles.selected,
          pressed && Platform.OS === 'ios' && !selected && styles.pressed,
        ]}
      >
        {icon ? <Leading icon={icon} selected={selected} /> : null}
        <View style={styles.body}>
          <Text style={styles.title}>{title}</Text>
          {description ? <Text style={styles.description}>{description}</Text> : null}
        </View>
        {trailing}
        {role === 'radio' ? (
          <View style={[styles.radio, selected && styles.radioOn]}>
            {selected ? <View style={styles.radioDot} /> : null}
          </View>
        ) : (
          <Icon name="chevron" size={18} color={colors.textMuted} />
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 64,
    paddingVertical: space[3],
    paddingHorizontal: space[4],
    backgroundColor: colors.bgElevated,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    ...shadow.sm,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.areaFrontdeskSubtle },
  pressed: { backgroundColor: colors.bgMuted },
  iconPlate: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPlateOn: { backgroundColor: colors.primary },
  body: { flex: 1, gap: 2 },
  title: { fontFamily: fontFamily.bodySemibold, fontSize: fontSize.base, lineHeight: 22, color: colors.text },
  description: { fontFamily: fontFamily.body, fontSize: fontSize.sm, lineHeight: 20, color: colors.textSecondary },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
});
