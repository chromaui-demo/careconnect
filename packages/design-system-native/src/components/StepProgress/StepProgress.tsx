import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { easeOut } from '../../motion/Motion';
import { useMotion } from '../../motion/MotionProvider';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, duration, fontFamily, fontSize, radius, space } from '../../tokens/tokens';

export interface StepProgressProps {
  /** 1-based index of the current step. */
  current: number;
  total: number;
  label?: string;
}

/**
 * "Step 2 of 4 · Choose a time" over a rounded track, one segment per step.
 * The current segment fills from the left when it mounts (480ms ease-out);
 * with motion off it is simply full.
 */
export function StepProgress({ current, total, label }: StepProgressProps) {
  const animate = useMotion();
  const fill = useSharedValue(animate ? 0 : 1);

  useEffect(() => {
    fill.value = animate ? withTiming(1, { duration: duration.slow, easing: easeOut }) : 1;
  }, [animate, current, fill]);

  const grow = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? 'Progress'}
      accessibilityValue={{ min: 1, max: total, now: current, text: `Step ${current} of ${total}` }}
      style={styles.wrapper}
    >
      <Text style={styles.caption}>
        <Text style={styles.step}>
          Step {current} of {total}
        </Text>
        {label ? ` · ${label}` : ''}
      </Text>
      <View style={styles.track}>
        {Array.from({ length: total }, (_, i) => {
          const n = i + 1;
          return (
            <View key={n} style={styles.segment}>
              {n < current ? <View style={[styles.fill, styles.full]} /> : null}
              {n === current ? <Animated.View style={[styles.fill, grow]} /> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2] },
  track: { flexDirection: 'row', gap: space[1] + 2 },
  segment: { flex: 1, height: 6, borderRadius: radius.full, backgroundColor: colors.bgMuted, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.primary },
  full: { width: '100%' },
  caption: { fontFamily: fontFamily.body, fontSize: fontSize.sm, lineHeight: 20, color: colors.textSecondary },
  step: { fontFamily: fontFamily.bodySemibold, color: colors.text, fontVariant: ['tabular-nums'] },
});
