import { useEffect } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon, colors, duration, easeOut, useMotion, type IconName } from '@careconnect/design-system-native';

/** Height of the icon slot the tab bar reserves (the iOS tab item icon size). */
export const TAB_ICON_HEIGHT = 28;

/**
 * Tab bar icon from the CareConnect icon set. The active tab sits on a mint
 * pill that grows in from the centre (240ms ease-out) while the icon takes the
 * evergreen tint; with motion off the pill simply appears.
 */
export function tabIcon(name: IconName) {
  return function TabBarIcon({ color, focused }: { color: ColorValue; focused: boolean; size: number }) {
    return <TabGlyph name={name} color={color} focused={focused} />;
  };
}

function TabGlyph({ name, color, focused }: { name: IconName; color: ColorValue; focused: boolean }) {
  const animate = useMotion();
  const on = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    const to = focused ? 1 : 0;
    on.value = animate ? withTiming(to, { duration: duration.base, easing: easeOut }) : to;
  }, [animate, focused, on]);

  const pill = useAnimatedStyle(() => ({
    opacity: on.value,
    transform: [{ scaleX: 0.5 + on.value * 0.5 }],
  }));

  return (
    <View style={styles.box}>
      {/* The pill sits behind the glyph: first in order and a lower zIndex, because on web an
          absolutely positioned layer otherwise paints over the static icon. */}
      <Animated.View style={[styles.pill, pill]} />
      <View style={styles.glyph}>
        <Icon name={name} size={22} color={color} strokeWidth={focused ? 2.25 : 1.9} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Wider than the tab bar's icon slot (31x28 on iOS); it overflows sideways, which the bar allows.
  box: { width: 52, height: TAB_ICON_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  glyph: { position: 'relative', zIndex: 1 },
  pill: {
    zIndex: 0,
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: 14,
    backgroundColor: colors.areaFrontdesk,
  },
});
