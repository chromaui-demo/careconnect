import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily, fontSize, minTouch, radius, signLabel, space } from '../../tokens/tokens';
import { Icon } from '../Icon/Icon';

export interface ChipGroupProps {
  label: string;
  options: string[];
  value: string | null;
  onChange: (value: string) => void;
}

/** Single-select pills for short option lists, such as a visit reason. The selected pill turns ink. */
export function ChipGroup({ label, options, value, onChange }: ChipGroupProps) {
  return (
    <View style={styles.wrapper} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(option)}
              android_ripple={
                Platform.OS === 'android' ? { color: 'rgba(15,26,23,0.08)', foreground: true } : undefined
              }
              style={({ pressed }) => [
                styles.chip,
                selected && styles.selected,
                pressed && !selected && Platform.OS === 'ios' && styles.pressed,
              ]}
            >
              {selected ? <Icon name="check" size={14} color={colors.signText} strokeWidth={2.5} /> : null}
              <Text style={[styles.chipLabel, selected && styles.selectedLabel]}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2] },
  label: { ...signLabel(14), color: colors.textSecondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1] + 2,
    minHeight: minTouch,
    paddingVertical: space[2],
    paddingHorizontal: space[4],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgElevated,
    overflow: 'hidden',
  },
  selected: { backgroundColor: colors.sign, borderColor: colors.sign },
  pressed: { backgroundColor: colors.bgMuted },
  chipLabel: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm + 1, color: colors.text },
  selectedLabel: { color: colors.signText },
});
