import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { duration, easeOutBezier } from '../tokens/tokens';
import { useMotion } from './MotionProvider';

/**
 * The CareConnect native motion system, built on Reanimated and gated by
 * `useMotion()` (MotionProvider override, else the OS Reduce Motion setting).
 * Every piece rests at its final, visible state: with motion off, content is
 * simply there.
 *
 * - Reveal: entrance — fade + 12px rise, staggered by `index` (50ms apart).
 * - usePressScale: press — controls settle to 0.97 and spring back.
 * - LiveDot: live — a pulsing halo for "happening now" signals.
 * - SwapText: state — changed text cross-fades into place.
 */
export const easeOut = Easing.bezier(...easeOutBezier);

export interface RevealProps {
  /** Position in a sequence; each step waits `duration.stagger` (50ms) longer. */
  index?: number;
  /** Extra delay before the sequence starts, in ms. */
  delay?: number;
  /** How far the content rises, in px. */
  distance?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** Fades and lifts its content into place on mount. Renders in place when motion is off. */
export function Reveal({ index = 0, delay = 0, distance = 12, style, children }: RevealProps) {
  const animate = useMotion();
  const progress = useSharedValue(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) {
      progress.value = 1;
      return;
    }
    progress.value = withDelay(
      delay + index * duration.stagger,
      withTiming(1, { duration: duration.slow - 60, easing: easeOut }),
    );
  }, [animate, delay, index, progress]);

  const entrance = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * distance }],
  }));

  return <Animated.View style={[style, entrance]}>{children}</Animated.View>;
}

/**
 * Press feedback for cards and buttons: scale to `to` on press-in, spring back
 * on release. Spread `handlers` onto the Pressable and `style` onto an
 * Animated.View around it (the Pressable's own style can stay a function).
 */
export function usePressScale(to = 0.97) {
  const animate = useMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const handlers = {
    onPressIn: () => {
      if (animate) scale.value = withTiming(to, { duration: duration.fast, easing: easeOut });
    },
    onPressOut: () => {
      scale.value = animate ? withSpring(1, { damping: 16, stiffness: 260, mass: 0.6 }) : 1;
    },
  };
  return { style, handlers };
}

export interface LiveDotProps {
  color: string;
  size?: number;
  /** Halo colour; defaults to the dot colour. */
  haloColor?: string;
}

/** A small dot with a halo that pulses outward every two seconds. A still dot when motion is off. */
export function LiveDot({ color, size = 8, haloColor }: LiveDotProps) {
  const animate = useMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!animate) {
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(withTiming(1, { duration: 1800, easing: easeOut }), -1, false);
  }, [animate, pulse]);

  const halo = useAnimatedStyle(() => ({
    opacity: pulse.value < 0.7 ? 0.55 * (1 - pulse.value / 0.7) : 0,
    transform: [{ scale: 1 + Math.min(pulse.value / 0.7, 1) * 1.6 }],
  }));

  const dot = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.dotBox, dot]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.abs, dot, { backgroundColor: haloColor ?? color }, halo]} />
      <View style={[dot, { backgroundColor: color }]} />
    </View>
  );
}

export interface SwapTextProps {
  /** Re-animates whenever this changes (usually the text itself). */
  value: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * Wraps text that changes in place (a countdown, a count): when `value`
 * changes the new content fades in over 240ms. The first render and every
 * render with motion off show the content as is.
 */
export function SwapText({ value, style, children }: SwapTextProps) {
  const animate = useMotion();
  const first = useRef(true);
  useEffect(() => {
    first.current = false;
  }, []);
  const entering = animate && !first.current ? FadeIn.duration(duration.base).easing(easeOut) : undefined;
  return (
    <Animated.View key={value} entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dotBox: { alignItems: 'center', justifyContent: 'center' },
  abs: { position: 'absolute' },
});
