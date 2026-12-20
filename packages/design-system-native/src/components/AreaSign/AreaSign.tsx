import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import Svg, { Path } from 'react-native-svg';
import { colors, fontFamily, radius, space } from '../../tokens/tokens';

/** The areas of care. Each owns a soft service hue (tint, deep ink, subtle) across every CareConnect surface. */
export type CareArea = 'frontdesk' | 'clinical' | 'labs' | 'billing' | 'messages';

export const CARE_AREAS: Record<CareArea, { label: string; fill: string; ink: string; subtle: string }> = {
  frontdesk: {
    label: 'Front desk',
    fill: colors.areaFrontdesk,
    ink: colors.areaFrontdeskInk,
    subtle: colors.areaFrontdeskSubtle,
  },
  clinical: {
    label: 'Clinical',
    fill: colors.areaClinical,
    ink: colors.areaClinicalInk,
    subtle: colors.areaClinicalSubtle,
  },
  labs: { label: 'Labs & results', fill: colors.areaLabs, ink: colors.areaLabsInk, subtle: colors.areaLabsSubtle },
  billing: { label: 'Billing', fill: colors.areaBilling, ink: colors.areaBillingInk, subtle: colors.areaBillingSubtle },
  messages: {
    label: 'Messages',
    fill: colors.areaMessages,
    ink: colors.areaMessagesInk,
    subtle: colors.areaMessagesSubtle,
  },
};

/**
 * Pictograms on a 24px grid with a 2px stroke and round caps and joins. Same
 * paths as the web AreaSign (packages/design-system/src/components/AreaSign).
 */
export const PICTOGRAMS: Record<CareArea | 'arrow', string> = {
  frontdesk: 'M4 20v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  clinical: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z',
  labs: 'M9 3h6M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.6L14 9.5V3M7 15h10',
  billing: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6M9 16h3',
  messages: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  arrow: 'M4 12h15M13 6l6 6-6 6',
};

export interface AreaPictogramProps {
  area: CareArea | 'arrow';
  size?: number;
  color?: string;
}

/** A single pictogram, decorative: pair it with visible text or an accessible label on the parent. */
export function AreaPictogram({ area, size = 20, color = colors.text }: AreaPictogramProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={PICTOGRAMS[area]} />
    </Svg>
  );
}

export type AreaSignSize = 'sm' | 'md' | 'lg';

export interface AreaSignProps {
  area: CareArea;
  /** plate: the rounded hue tile with its pictogram. tag: the tile plus the area name. */
  variant?: 'plate' | 'tag';
  size?: AreaSignSize;
  /** Overrides the area name shown by the tag variant (and read by screen readers). */
  label?: string;
  style?: StyleProp<ViewStyle>;
}

const tileSize: Record<AreaSignSize, { box: number; glyph: number; text: number; r: number }> = {
  sm: { box: 24, glyph: 14, text: 13, r: radius.sm },
  md: { box: 36, glyph: 18, text: 14, r: radius.md },
  lg: { box: 52, glyph: 26, text: 16, r: radius.lg },
};

/** One area of care: a soft rounded tile in its hue with the pictogram in its ink, optionally with its name. */
export function AreaSign({ area, variant = 'plate', size = 'md', label, style }: AreaSignProps) {
  const a = CARE_AREAS[area];
  const name = label ?? a.label;
  const s = tileSize[size];
  return (
    <View
      accessible
      accessibilityRole={variant === 'plate' ? 'image' : 'text'}
      accessibilityLabel={name}
      style={[styles.sign, style]}
    >
      <View style={[styles.tile, { width: s.box, height: s.box, backgroundColor: a.fill, borderRadius: s.r }]}>
        <AreaPictogram area={area} size={s.glyph} color={a.ink} />
      </View>
      {variant === 'tag' ? (
        <Text style={[styles.label, { fontSize: s.text, lineHeight: s.text + 6 }]} maxFontSizeMultiplier={1.6}>
          {name}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sign: { flexDirection: 'row', alignItems: 'center', gap: space[2], alignSelf: 'flex-start' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.textSecondary, fontFamily: fontFamily.bodyMedium },
});
