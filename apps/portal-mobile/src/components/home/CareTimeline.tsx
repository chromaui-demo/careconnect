import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import {
  LiveDot,
  Reveal,
  Skeleton,
  Text,
  colors,
  duration,
  easeOut,
  figure,
  fontFamily,
  headline,
  radius,
  shadow,
  space,
  useMotion,
  usePressScale,
} from '@careconnect/design-system-native';
import { splitTimeline, type TimelineEntry, type TimelineKind, type TimelineTarget } from '../../lib/homeTimeline';
import { toDate, type Now } from '../../lib/time';
import { useNow } from '../../lib/useNow';

export interface CareTimelineProps {
  entries: TimelineEntry[];
  /**
   * Where the Today marker sits and how dates are labelled. Stories pass a
   * fixed value; the app leaves it unset to follow the real clock.
   */
  now?: Now;
  /** Shows placeholder rows while the first load is in flight. */
  loading?: boolean;
  onAction: (target: TimelineTarget) => void;
  /** Shown under the empty message, e.g. a "Book a visit" button. */
  emptyAction?: ReactNode;
  /** Reveal index of the first row, so rows continue the screen's entrance sequence. */
  revealFrom?: number;
}

interface Hue {
  dot: string;
  pillBg: string;
  pillFg: string;
}

// Service hues by entry type, as in the approved home sketch: results lilac,
// paperwork amber, visits evergreen, refills coral (needs attention), bills sky
// with the ink pill as the strong action.
const HUES: Record<TimelineKind, Hue> = {
  lab: { dot: colors.areaMessagesInk, pillBg: colors.areaMessages, pillFg: colors.areaMessagesInk },
  paperwork: { dot: colors.areaLabsInk, pillBg: colors.areaFrontdesk, pillFg: colors.areaFrontdeskInk },
  visit: { dot: colors.primaryText, pillBg: colors.areaFrontdesk, pillFg: colors.areaFrontdeskInk },
  refill: { dot: colors.accentLight, pillBg: colors.areaBilling, pillFg: colors.areaBillingInk },
  billing: { dot: colors.areaClinicalInk, pillBg: colors.sign, pillFg: colors.signText },
};

const DAY = 24 * 60 * 60 * 1000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Small label over the day number: "Today", a weekday within the week, else the month. */
function dateParts(iso: string, now: Date): { top: string; day: string; spoken: string } {
  const at = new Date(iso);
  const days = Math.round((startOfDay(at) - startOfDay(now)) / DAY);
  const top =
    days === 0
      ? 'Today'
      : Math.abs(days) < 7
        ? at.toLocaleDateString('en-US', { weekday: 'short' })
        : at.toLocaleDateString('en-US', { month: 'short' });
  return {
    top,
    day: String(at.getDate()),
    spoken: days === 0 ? 'Today' : at.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
  };
}

const todayLabel = (now: Date) =>
  `Today, ${now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`;

function Pill({ label, hue, onPress }: { label: string; hue: Hue; onPress: () => void }) {
  const press = usePressScale();
  return (
    <Animated.View style={[styles.pillWrap, press.style]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        onPressIn={press.handlers.onPressIn}
        onPressOut={press.handlers.onPressOut}
        hitSlop={8}
        style={({ pressed }) => [styles.pill, { backgroundColor: hue.pillBg }, pressed && styles.pressed]}
      >
        <Text style={[styles.pillText, { color: hue.pillFg }]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** A rounded progress track whose fill grows into place (set directly when motion is off). */
export function ProgressTrack({ done, total }: { done: number; total: number }) {
  const animate = useMotion();
  const pct = total > 0 ? Math.min(100, Math.max(0, (done / total) * 100)) : 0;
  const width = useSharedValue(animate ? 0 : pct);
  useEffect(() => {
    width.value = animate ? withTiming(pct, { duration: duration.slow, easing: easeOut }) : pct;
  }, [animate, pct, width]);
  const fill = useAnimatedStyle(() => ({ width: `${width.value}%` }));
  return (
    <View
      style={styles.track}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${done} of ${total} done`}
      accessibilityValue={{ min: 0, max: total, now: done }}
    >
      <Animated.View style={[styles.trackFill, fill]} />
    </View>
  );
}

function Rail({ first, last, children }: { first: boolean; last: boolean; children: ReactNode }) {
  return (
    <View style={styles.rail}>
      <View
        style={[styles.line, first && styles.lineFromDot, last && styles.lineToDot, first && last && styles.lineNone]}
      />
      {children}
    </View>
  );
}

function Row({
  entry,
  now,
  first,
  last,
  onAction,
}: {
  entry: TimelineEntry;
  now: Date;
  first: boolean;
  last: boolean;
  onAction: (t: TimelineTarget) => void;
}) {
  const hue = HUES[entry.kind];
  const date = entry.at ? dateParts(entry.at, now) : null;
  const spoken = [date?.spoken, entry.title, entry.quote ? `${entry.quote.by}: ${entry.quote.text}` : entry.detail]
    .filter(Boolean)
    .join('. ');

  const body = (
    <>
      <Text style={styles.title}>{entry.title}</Text>
      {entry.quote ? (
        <Text style={styles.detail}>
          <Text style={styles.quoteBy}>{entry.quote.by}: </Text>“{entry.quote.text}”
        </Text>
      ) : entry.detail ? (
        <Text style={styles.detail}>{entry.detail}</Text>
      ) : null}
    </>
  );

  return (
    <View style={styles.row}>
      <View style={styles.date} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {date ? (
          <>
            <Text style={styles.dateTop} maxFontSizeMultiplier={1.4}>
              {date.top}
            </Text>
            <Text style={styles.dateDay} maxFontSizeMultiplier={1.4}>
              {date.day}
            </Text>
          </>
        ) : null}
      </View>
      <Rail first={first} last={last}>
        <View style={[styles.dot, { backgroundColor: hue.dot }]} />
      </Rail>
      <View style={styles.content}>
        {entry.open ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={spoken}
            onPress={() => onAction(entry.open!)}
            style={({ pressed }) => [styles.body, pressed && styles.pressed]}
          >
            {body}
          </Pressable>
        ) : (
          <View style={styles.body} accessible accessibilityLabel={spoken}>
            {body}
          </View>
        )}
        {entry.progress ? <ProgressTrack done={entry.progress.done} total={entry.progress.total} /> : null}
        {entry.action ? (
          <Pill label={entry.action.label} hue={hue} onPress={() => onAction(entry.action!.target)} />
        ) : null}
      </View>
    </View>
  );
}

function TodayMarker({ now, first, last }: { now: Date; first: boolean; last: boolean }) {
  const label = todayLabel(now);
  return (
    <View style={styles.todayRow} accessible accessibilityLabel={label}>
      <View style={styles.date} />
      <Rail first={first} last={last}>
        <View style={styles.liveRing}>
          <LiveDot color={colors.success} size={10} />
        </View>
      </Rail>
      <View style={styles.todayContent}>
        <Text style={styles.todayText} numberOfLines={1}>
          {label}
        </Text>
        <View style={styles.todayRule} />
      </View>
    </View>
  );
}

function LoadingRows() {
  return (
    <View style={styles.loading} accessibilityLabel="Loading what’s coming up" accessible>
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.row}>
          <View style={styles.date}>
            <Skeleton width={28} height={12} />
            <Skeleton width={22} height={18} style={styles.skelGap} />
          </View>
          <View style={styles.rail} />
          <View style={styles.content}>
            <Skeleton width="80%" height={16} />
            <Skeleton width="60%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * "Coming up": a vertical timeline of dated items with a hue dot by type,
 * split by a live Today marker placed relative to `now`. Past items (a new
 * result, a refill request) sit above it; to-dos due now (paperwork, a
 * balance) and upcoming visits and reminders below.
 */
export function CareTimeline({ entries, now, loading, onAction, emptyAction, revealFrom = 0 }: CareTimelineProps) {
  const current = useNow(now);
  const { past, ahead } = splitTimeline(entries, toDate(current));
  const total = past.length + 1 + ahead.length;

  return (
    <View style={styles.shadow}>
      <View style={styles.card}>
        <Text style={styles.heading} accessibilityRole="header">
          Coming up
        </Text>
        {loading ? (
          <LoadingRows />
        ) : entries.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.title}>You’re all caught up</Text>
            <Text style={styles.detail}>New results, visits, refills and bills will show up here as they come in.</Text>
            {emptyAction}
          </View>
        ) : (
          <View>
            {past.map((e, i) => (
              <Reveal key={e.id} index={revealFrom + i} distance={8}>
                <Row entry={e} now={current} first={i === 0} last={false} onAction={onAction} />
              </Reveal>
            ))}
            <Reveal index={revealFrom + past.length} distance={8}>
              <TodayMarker now={current} first={past.length === 0} last={ahead.length === 0} />
            </Reveal>
            {ahead.map((e, i) => (
              <Reveal key={e.id} index={revealFrom + past.length + 1 + i} distance={8}>
                <Row
                  entry={e}
                  now={current}
                  first={false}
                  last={past.length + 1 + i === total - 1}
                  onAction={onAction}
                />
              </Reveal>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const DATE_W = 40;
const RAIL_W = 20;
const DOT = 12;

const styles = StyleSheet.create({
  shadow: { borderRadius: radius.xl, backgroundColor: colors.bgElevated, ...shadow.sm },
  card: { borderRadius: radius.xl, backgroundColor: colors.bgElevated, padding: space[5], gap: space[4] },
  heading: { ...headline(20), color: colors.text },
  row: { flexDirection: 'row', gap: space[2] },
  date: { width: DATE_W, alignItems: 'flex-end', paddingTop: 1 },
  dateTop: { fontFamily: fontFamily.body, fontSize: 12, lineHeight: 15, color: colors.textMuted },
  dateDay: { ...figure(18), color: colors.text },
  rail: { width: RAIL_W, alignItems: 'center' },
  line: { position: 'absolute', top: 0, bottom: 0, width: 1.5, backgroundColor: colors.border },
  lineFromDot: { top: (DOT + 6) / 2 },
  lineToDot: { bottom: undefined, height: (DOT + 6) / 2 },
  lineNone: { display: 'none' },
  // A 12pt dot inside a 3pt ring of the card colour, so it sits clear of the rail.
  dot: {
    width: DOT + 6,
    height: DOT + 6,
    borderRadius: (DOT + 6) / 2,
    borderWidth: 3,
    borderColor: colors.bgElevated,
  },
  content: { flex: 1, minWidth: 0, gap: space[2], paddingBottom: space[5] },
  body: { gap: 3, borderRadius: radius.sm },
  pressed: { opacity: 0.7 },
  title: { fontFamily: fontFamily.bodySemibold, fontSize: 16, lineHeight: 21, color: colors.text },
  detail: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  quoteBy: { fontFamily: fontFamily.bodyMedium, color: colors.text },
  pillWrap: { alignSelf: 'flex-start' },
  pill: {
    minHeight: 32,
    paddingHorizontal: space[3] + 2,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontFamily: fontFamily.bodySemibold, fontSize: 14, lineHeight: 18 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden', maxWidth: 220 },
  trackFill: { height: '100%', borderRadius: 3, backgroundColor: colors.primaryText },
  todayRow: { flexDirection: 'row', gap: space[2], paddingBottom: space[5] },
  liveRing: {
    width: DOT + 6,
    height: DOT + 6,
    borderRadius: (DOT + 6) / 2,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayContent: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: DOT + 6 },
  todayText: {
    fontFamily: fontFamily.bodySemibold,
    fontSize: 13,
    lineHeight: 17,
    color: colors.primaryText,
    flexShrink: 1,
  },
  todayRule: { flex: 1, height: 1, backgroundColor: colors.successSubtle, minWidth: space[4] },
  loading: { gap: 0 },
  skelGap: { marginTop: 4 },
  empty: { gap: space[2], alignItems: 'flex-start' },
});
