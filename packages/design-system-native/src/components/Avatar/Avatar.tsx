import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { fontFamily } from '../../tokens/tokens';
import { CARE_AREAS, type CareArea } from '../AreaSign/AreaSign';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  name: string;
  size?: AvatarSize;
  /** A photo (e.g. `require('./dr-maya-chen.jpg')`). Without one, initials sit on a hue tint. */
  image?: ImageSourcePropType;
  /** Fix the tint; by default the name picks one of the service hues so a person keeps their colour. */
  hue?: CareArea;
  /** On a dark surface (the evergreen hero): adds a light ring so the circle doesn't sink into it. */
  onSign?: boolean;
}

const dimension: Record<AvatarSize, number> = { sm: 32, md: 40, lg: 56, xl: 72 };
const HUES: CareArea[] = ['frontdesk', 'clinical', 'messages', 'labs', 'billing'];

export function initials(name: string): string {
  const parts = name
    .replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter((p) => /^[a-z]/i.test(p));
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** The same name always gets the same hue. */
export function hueFor(name: string): CareArea {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return HUES[h % HUES.length];
}

/** A circle: the person's photo, or their initials in the deep ink of a soft hue tint. */
export function Avatar({ name, size = 'md', image, hue, onSign }: AvatarProps) {
  const d = dimension[size];
  const a = CARE_AREAS[hue ?? hueFor(name)];
  const shape = { width: d, height: d, borderRadius: d / 2 };
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[styles.avatar, shape, { backgroundColor: a.fill }, onSign && styles.onSign]}
    >
      {image ? (
        <Image source={image} style={shape} resizeMode="cover" accessibilityIgnoresInvertColors />
      ) : (
        <Text style={[styles.text, { fontSize: Math.round(d * 0.38), color: a.ink }]} allowFontScaling={false}>
          {initials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  onSign: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  text: { fontFamily: fontFamily.bodySemibold, includeFontPadding: false },
});
