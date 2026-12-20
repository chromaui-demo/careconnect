import { StyleSheet, View } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors, fontFamily } from '../../tokens/tokens';

export interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  /** `ink` for the wordmark on light ground (default); `sign` for white on a dark surface. */
  tone?: 'ink' | 'sign';
  /** Hide the wordmark and show only the mark. */
  markOnly?: boolean;
}

const dims = { sm: { mark: 26, text: 17 }, md: { mark: 32, text: 20 }, lg: { mark: 44, text: 28 } } as const;

/** The pulse colour. No token holds this mint on native (the web dark theme's primary-text matches it). */
const pulseMint = '#7FE0B4';

/**
 * The "Pulse C" mark: a white C opening into a mint heartbeat on an evergreen tile. At 24pt and
 * below it draws the small mark (heavier strokes, one pulse peak) so it stays legible.
 */
export function LogoMark({
  size = 32,
  onDark,
}: {
  size?: number;
  /** On evergreen or dark ground: a faint white hairline keeps the tile's edge visible. */
  onDark?: boolean;
}) {
  const small = size <= 24;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no">
      <Rect
        x={0}
        y={0}
        width={48}
        height={48}
        rx={small ? 11 : 12}
        fill={colors.primary}
        stroke={onDark ? 'rgba(255,255,255,0.28)' : undefined}
        strokeWidth={onDark ? 2 : undefined}
      />
      {small ? (
        <>
          <Path
            d="M32.8 13.2 A14 14 0 1 0 32.8 34.8"
            fill="none"
            stroke={colors.textInverse}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <Path
            d="M20 24 H26 L30.5 15.5 L35 24 H40.5"
            fill="none"
            stroke={pulseMint}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <Path
            d="M33.2 14.6 A13 13 0 1 0 33.2 33.4"
            fill="none"
            stroke={colors.textInverse}
            strokeWidth={4.4}
            strokeLinecap="round"
          />
          <Path
            d="M19 24 H25.5 L28.5 17 L32.5 31 L35.3 24 H40"
            fill="none"
            stroke={pulseMint}
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </Svg>
  );
}

/** The mark and the "CareConnect" wordmark in Figtree semibold, sentence case. */
export function Logo({ size = 'md', tone = 'ink', markOnly }: LogoProps) {
  const d = dims[size];
  return (
    <View style={styles.logo} accessible accessibilityRole="image" accessibilityLabel="CareConnect">
      <LogoMark size={d.mark} onDark={tone === 'sign'} />
      {markOnly ? null : (
        <Text
          style={[
            styles.word,
            {
              fontSize: d.text,
              letterSpacing: -d.text * 0.02,
              color: tone === 'sign' ? colors.signText : colors.text,
            },
          ]}
          allowFontScaling={false}
        >
          CareConnect
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  word: { fontFamily: fontFamily.bodySemibold, includeFontPadding: false },
});
