import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, fontFamily, fontSize, headline, space } from '../../tokens/tokens';
import { AreaSign, type CareArea } from '../AreaSign/AreaSign';

export interface ScreenProps {
  title?: string;
  subtitle?: string;
  /** Shows the area's hue tile beside the title, like the web PageHeader. */
  area?: CareArea;
  /** Rendered beside the title, e.g. a small action button. */
  headerAction?: ReactNode;
  /**
   * A light top bar pinned above the scroll area (e.g. the Logo and an
   * Avatar), on the page ground under the top safe-area inset. Status-bar
   * content stays dark. The title below it reads as the screen's large title.
   */
  band?: ReactNode;
  /** Pinned below the scroll area — the primary action on form steps. */
  footer?: ReactNode;
  /** Wrap the content in a ScrollView (default). Turn off for lists that scroll themselves. */
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Safe-area edges to pad; drop 'top' under a navigation header. */
  edges?: Edge[];
  children: ReactNode;
}

export function Screen({
  title,
  subtitle,
  area,
  headerAction,
  band,
  footer,
  scroll = true,
  refreshing,
  onRefresh,
  edges = ['top', 'left', 'right'],
  children,
}: ScreenProps) {
  const header = title ? (
    <View style={styles.header}>
      {area ? <AreaSign area={area} size="md" style={styles.plate} /> : null}
      <View style={styles.headerText}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {headerAction}
    </View>
  ) : null;

  const contentEdges = band ? edges.filter((e) => e !== 'top') : edges;
  return (
    <View style={styles.root}>
      {band ? (
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.band}>
          <View style={styles.bandRow}>{band}</View>
        </SafeAreaView>
      ) : null}
      <SafeAreaView style={styles.safe} edges={contentEdges}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={!!refreshing}
                  onRefresh={onRefresh}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                />
              ) : undefined
            }
          >
            {header}
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, styles.fill]}>
            {header}
            {children}
          </View>
        )}
        {footer ? (
          <SafeAreaView edges={['bottom']} style={styles.footer}>
            {footer}
          </SafeAreaView>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1, backgroundColor: colors.bg },
  band: { backgroundColor: colors.bg },
  bandRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[3],
    paddingHorizontal: space[5],
  },
  content: { paddingHorizontal: space[5], paddingTop: space[4], paddingBottom: space[10], gap: space[5] },
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3], paddingTop: space[2] },
  plate: { marginTop: 0 },
  headerText: { flex: 1, gap: space[1] },
  title: { ...headline(fontSize['3xl']), color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.base, lineHeight: 22, color: colors.textSecondary },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[3],
    paddingHorizontal: space[5],
    paddingTop: space[3],
    paddingBottom: space[3],
    backgroundColor: colors.bgElevated,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
