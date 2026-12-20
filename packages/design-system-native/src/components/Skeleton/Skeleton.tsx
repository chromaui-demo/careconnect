import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useMotion } from '../../motion/MotionProvider';
import { colors, radius, shadow, space } from '../../tokens/tokens';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  /** Corner radius; defaults to a soft 6. */
  rounded?: number;
  style?: StyleProp<ViewStyle>;
}

const SHINE = 140;

/**
 * A placeholder block in the shape of content that is loading. A soft light
 * sweeps across it every 1.4s; with motion off it is a still block, so
 * snapshots under reduced motion stay stable.
 */
export function Skeleton({ width = '100%', height = 14, rounded = radius.sm, style }: SkeletonProps) {
  const animate = useMotion();
  const x = useSharedValue(0);
  const w = useSharedValue(0);

  useEffect(() => {
    if (!animate) {
      x.value = 0;
      return;
    }
    x.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [animate, x]);

  const sweep = useAnimatedStyle(() => ({
    transform: [{ translateX: -SHINE + x.value * (w.value + SHINE * 2) }],
  }));

  return (
    <View
      onLayout={(e) => {
        w.value = e.nativeEvent.layout.width;
      }}
      style={[styles.block, { width, height, borderRadius: rounded }, style]}
    >
      {animate ? (
        <Animated.View style={[styles.shine, sweep]}>
          <Svg width={SHINE} height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="cc-skeleton-shine" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.65} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#cc-skeleton-shine)" />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

export interface SkeletonCardProps {
  /** Show a leading date tile, as on appointment cards. */
  plate?: boolean;
  lines?: number;
}

/** A card-shaped placeholder: optional rounded tile plus a few text lines. */
export function SkeletonCard({ plate = true, lines = 3 }: SkeletonCardProps) {
  return (
    <View style={styles.card} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {plate ? <Skeleton width={56} height={64} rounded={radius.md} /> : null}
      <View style={styles.lines}>
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} width={i === 0 ? '45%' : i === 1 ? '80%' : '60%'} height={i === 1 ? 18 : 12} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.bgMuted, overflow: 'hidden' },
  shine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: SHINE },
  card: {
    flexDirection: 'row',
    gap: space[3],
    padding: space[4],
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.sm,
  },
  lines: { flex: 1, gap: space[2], paddingTop: space[1] },
});
