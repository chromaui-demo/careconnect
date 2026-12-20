import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import {
  Icon,
  Text,
  colors,
  fontFamily,
  radius,
  shadow,
  space,
  usePressScale,
  type IconName,
} from '@careconnect/design-system-native';

export type QuickAction = 'book' | 'message' | 'refill';

export interface QuickActionsProps {
  onAction: (action: QuickAction) => void;
  /** Unread messages, shown as a count on "Message care team". */
  unreadMessages?: number;
  /** Hide "Request refill" when there is nothing to refill. */
  canRequestRefill?: boolean;
}

const ACTIONS: Array<{ id: QuickAction; label: string; icon: IconName }> = [
  { id: 'book', label: 'Book a visit', icon: 'plus' },
  { id: 'message', label: 'Message care team', icon: 'message' },
  { id: 'refill', label: 'Request refill', icon: 'pill' },
];

function ActionPill({
  label,
  icon,
  count,
  onPress,
}: {
  label: string;
  icon: IconName;
  count?: number;
  onPress: () => void;
}) {
  const press = usePressScale();
  const a11y = count ? `${label}, ${count} unread` : label;
  return (
    <Animated.View style={press.style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y}
        onPress={onPress}
        onPressIn={press.handlers.onPressIn}
        onPressOut={press.handlers.onPressOut}
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      >
        <Icon name={icon} size={18} color={colors.text} />
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        {count ? (
          <View style={styles.count}>
            <Text style={styles.countText} maxFontSizeMultiplier={1.4}>
              {count > 99 ? '99+' : count}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/** The home tab's quick actions: white pills in a strip that scrolls sideways on small phones. */
export function QuickActions({ onAction, unreadMessages = 0, canRequestRefill = true }: QuickActionsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.strip}
      accessibilityLabel="Quick actions"
    >
      {ACTIONS.filter((a) => a.id !== 'refill' || canRequestRefill).map((a) => (
        <ActionPill
          key={a.id}
          label={a.label}
          icon={a.icon}
          count={a.id === 'message' ? unreadMessages : undefined}
          onPress={() => onAction(a.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Bleed to the screen edges so the last pill scrolls out from under the padding.
  bleed: { marginHorizontal: -space[5], flexGrow: 0 },
  strip: { paddingHorizontal: space[5], paddingVertical: space[1], gap: space[2] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    minHeight: 44,
    paddingHorizontal: space[4],
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm,
  },
  pressed: { backgroundColor: colors.bgMuted },
  label: { fontFamily: fontFamily.bodySemibold, fontSize: 15, lineHeight: 20, color: colors.text },
  count: {
    minWidth: 20,
    minHeight: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontFamily: fontFamily.bodySemibold, fontSize: 12, lineHeight: 15, color: colors.text },
});
