import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { ScaledText as Text, useLargeText } from '../../text/FontScale';
import { colors, fontFamily, fontSize, signLabel, space } from '../../tokens/tokens';
import { Icon } from '../Icon/Icon';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Small label above the title, e.g. who and when. */
  overline?: string;
  /**
   * Kept on the overline's line at its end, e.g. a date and an unread badge.
   * The overline gives way (one line, truncated) so this never wraps.
   */
  meta?: ReactNode;
  /** Spoken label for a pressable row; defaults to the overline, title and subtitle. */
  accessibilityLabel?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  /** Hide the bottom hairline on the last row of a group. */
  last?: boolean;
  /**
   * Put `trailing` under the text instead of beside it. Defaults to on at
   * accessibility text sizes so long text never squeezes the trailing content.
   */
  stacked?: boolean;
}

export function ListRow({
  title,
  subtitle,
  overline,
  meta,
  accessibilityLabel,
  leading,
  trailing,
  onPress,
  last,
  stacked,
}: ListRowProps) {
  const large = useLargeText();
  const stack = stacked ?? large;
  const content = (
    <>
      {leading}
      <View style={styles.body}>
        {meta ? (
          <View style={[styles.overlineRow, stack && styles.overlineWrap]}>
            <Text style={[styles.overline, !stack && styles.overlineShrink]} numberOfLines={stack ? undefined : 1}>
              {overline ?? ''}
            </Text>
            <View style={styles.meta}>{meta}</View>
          </View>
        ) : overline ? (
          <Text style={styles.overline}>{overline}</Text>
        ) : null}
        <Text style={styles.title} numberOfLines={stack ? undefined : 2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={stack ? undefined : 2}>
            {subtitle}
          </Text>
        ) : null}
        {stack && trailing ? <View style={styles.stackedTrailing}>{trailing}</View> : null}
      </View>
      {!stack ? trailing : null}
      {onPress ? (
        <View style={styles.chevron} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Icon name="chevron" size={18} color={colors.textMuted} />
        </View>
      ) : null}
    </>
  );
  const rowStyle = [styles.row, !last && styles.divider];
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [overline, title, subtitle].filter(Boolean).join(', ')}
      onPress={onPress}
      android_ripple={Platform.OS === 'android' ? { color: 'rgba(15,26,23,0.06)' } : undefined}
      style={({ pressed }) => [rowStyle, pressed && Platform.OS === 'ios' && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[3] + 2,
    backgroundColor: colors.bgElevated,
    minHeight: 60,
  },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  pressed: { backgroundColor: colors.bgMuted },
  body: { flex: 1, gap: 2 },
  overline: { ...signLabel(13), color: colors.textSecondary },
  overlineRow: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 24 },
  overlineShrink: { flex: 1, minWidth: 0 },
  // At large text sizes the meta wraps under the overline rather than squeezing it.
  overlineWrap: { flexWrap: 'wrap' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexShrink: 0 },
  title: { fontFamily: fontFamily.bodySemibold, fontSize: fontSize.base, lineHeight: 22, color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.sm, lineHeight: 20, color: colors.textSecondary },
  stackedTrailing: { marginTop: space[2], alignItems: 'flex-start' },
  chevron: { marginLeft: space[1] },
});
