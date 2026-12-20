import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, figure, fontFamily, fontSize, minTouch, radius, signLabel, space } from '../../tokens/tokens';
import { groupSlotsByDay, type Slot } from './groupSlots';

export type { Slot } from './groupSlots';

export interface SlotPickerProps {
  slots: Slot[];
  selectedId?: string | null;
  onSelect: (slot: Slot) => void;
  /** Formats a slot's time; defaults to e.g. "9:30 AM". */
  formatTime?: (iso: string) => string;
  emptyLabel?: string;
}

/** Gap between time cells, both across and down. */
const GAP = space[2];

const defaultFormatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** Splits "9:30 AM" into the figure and its meridiem so the time can lead. */
function splitTime(label: string): [string, string] {
  const m = label.match(/^(.*?)\s*([AP]\.?M\.?)$/i);
  return m ? [m[1], m[2].toUpperCase()] : [label, ''];
}

/** Day strip plus a grid of times for the chosen day — a phone-sized stand-in for the web week calendar. */
export function SlotPicker({
  slots,
  selectedId,
  onSelect,
  formatTime = defaultFormatTime,
  emptyLabel = 'No open times',
}: SlotPickerProps) {
  const days = useMemo(() => groupSlotsByDay(slots), [slots]);
  const selectedDay = days.find((d) => d.slots.some((s) => s.id === selectedId))?.key;
  const [dayKey, setDayKey] = useState<string | undefined>(selectedDay ?? days[0]?.key);
  const day = days.find((d) => d.key === dayKey) ?? days[0];

  if (!day) return <Text style={styles.empty}>{emptyLabel}</Text>;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.days}
        accessibilityRole="tablist"
      >
        {days.map((d) => {
          const active = d.key === day.key;
          return (
            <Pressable
              key={d.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${d.weekday} ${d.month} ${d.date}, ${d.slots.length} times`}
              onPress={() => setDayKey(d.key)}
              android_ripple={
                Platform.OS === 'android' ? { color: 'rgba(15,26,23,0.08)', foreground: true } : undefined
              }
              style={[styles.day, active && styles.dayActive]}
            >
              <Text style={[styles.weekday, active && styles.onActiveMuted]}>{d.weekday}</Text>
              <Text style={[styles.date, active && styles.onActive]}>{d.date}</Text>
              <Text style={[styles.month, active && styles.onActiveMuted]}>{d.month}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.times} accessibilityRole="radiogroup" accessibilityLabel="Open times">
        {day.slots.map((s) => {
          const active = s.id === selectedId;
          const [clock, meridiem] = splitTime(formatTime(s.startTime));
          return (
            <View key={s.id} style={styles.cell}>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                accessibilityLabel={`${formatTime(s.startTime)}${s.detail ? ` with ${s.detail}` : ''}`}
                onPress={() => onSelect(s)}
                android_ripple={
                  Platform.OS === 'android' ? { color: 'rgba(15,26,23,0.08)', foreground: true } : undefined
                }
                style={({ pressed }) => [
                  styles.time,
                  pressed && !active && Platform.OS === 'ios' && styles.timePressed,
                  active && styles.timeActive,
                ]}
              >
                <Text style={styles.timeLine}>
                  <Text style={[styles.clock, active && styles.onActive]}>{clock}</Text>
                  {meridiem ? (
                    <Text style={[styles.meridiem, active && styles.onPrimaryMuted]}> {meridiem}</Text>
                  ) : null}
                </Text>
                {s.detail ? (
                  <Text style={[styles.timeDetail, active && styles.onPrimaryMuted]} numberOfLines={2}>
                    {s.detail}
                  </Text>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[4] },
  days: { gap: space[2] },
  day: {
    width: 60,
    minHeight: minTouch,
    paddingVertical: space[2] + 2,
    alignItems: 'center',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    overflow: 'hidden',
  },
  dayActive: { backgroundColor: colors.sign, borderColor: colors.sign },
  weekday: { ...signLabel(12), color: colors.textSecondary },
  date: { ...figure(22), color: colors.text, marginVertical: 1 },
  month: { ...signLabel(12), color: colors.textSecondary },
  onActive: { color: colors.signText },
  onActiveMuted: { color: colors.signMuted },
  onPrimaryMuted: { color: colors.areaFrontdesk },
  // A three-column grid that fills the width exactly: each cell is a third of a row widened
  // by one gap, padded by half a gap on each side, so the outer edges line up with the content.
  times: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -GAP / 2, rowGap: GAP },
  cell: { width: '33.3333%', paddingHorizontal: GAP / 2 },
  time: {
    flexGrow: 1,
    minHeight: 56,
    paddingVertical: space[2],
    paddingHorizontal: space[2],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgElevated,
    overflow: 'hidden',
  },
  timePressed: { backgroundColor: colors.bgMuted },
  timeActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  timeLine: { textAlign: 'center' },
  clock: { ...figure(18), color: colors.text },
  meridiem: { ...signLabel(13), color: colors.textSecondary },
  timeDetail: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 1,
  },
  empty: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textSecondary },
});
