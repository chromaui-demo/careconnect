import { useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import type { Appointment } from '@careconnect/api-client';
import {
  AreaSign,
  Avatar,
  Badge,
  Button,
  Icon,
  LiveDot,
  Skeleton,
  SwapText,
  Text,
  colors,
  figure,
  fontFamily,
  headline,
  radius,
  shadow,
  space,
  useLargeText,
} from '@careconnect/design-system-native';
import { relativeVisitLabel, type Now } from '../../lib/time';
import { useNow } from '../../lib/useNow';

export interface NextVisitHeroProps {
  visit: Appointment;
  /**
   * The time the countdown is measured from. Stories pass a fixed value so
   * snapshots are stable; the app leaves it unset to follow the real clock.
   */
  now?: Now;
  /** The clinician's photo; without one their initials sit beside the details. */
  photo?: ImageSourcePropType;
  /** Primary action: check in early (in person), join details (virtual) or open the visit once checked in. */
  onCheckIn: () => void;
  onReschedule?: () => void;
  /** Opens maps for an in-person visit. Hidden for video visits. */
  onDirections?: () => void;
}

const dayLabel = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const timeLabel = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const PHOTO_HEIGHT = 216;
/** Width over height of the portrait stand-ins (all 800×1000); the frame shows the top of it. */
const PHOTO_ASPECT = 0.8;
const MINT = colors.areaFrontdesk;
const ON_PRIMARY_MUTED = 'rgba(255,255,255,0.74)';

/**
 * The patient's next visit, the one thing that leads the home tab: an
 * evergreen hero with the clinician's photo, a live countdown chip measured
 * from `now`, the date large, time and reason, where and with whom, and the
 * actions (check in early, reschedule, directions). The countdown
 * cross-fades when it changes and the dot pulses; both rest when motion is off.
 */
export function NextVisitHero({ visit, now, photo, onCheckIn, onReschedule, onDirections }: NextVisitHeroProps) {
  const current = useNow(now);
  const large = useLargeText();
  const at = new Date(visit.scheduledTime);
  const virtual = visit.serviceMode === 'virtual';
  const checkedIn = visit.status === 'in-office';
  const countdown = relativeVisitLabel(visit.scheduledTime, current);
  const place = virtual ? 'Video visit' : visit.location;
  const primary = checkedIn ? 'Visit details' : virtual ? 'Join details' : 'Check in early';
  const directions = !virtual && onDirections;
  // The photo's box is sized in points from the frame's measured width, not with aspectRatio on an
  // absolutely positioned image (react-native-web drops that and the face renders hugely zoomed).
  const [frameWidth, setFrameWidth] = useState(0);

  return (
    <View style={styles.shadow}>
      <View style={styles.hero}>
        {photo ? (
          <View style={styles.photoFrame} onLayout={(e) => setFrameWidth(e.nativeEvent.layout.width)}>
            <Image
              source={photo}
              style={[styles.photo, { width: frameWidth, height: Math.round(frameWidth / PHOTO_ASPECT) }]}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
              accessible
              accessibilityLabel={`Photo of ${visit.provider}`}
            />
          </View>
        ) : null}

        <View style={styles.body}>
          <View style={styles.chipRow}>
            <View style={styles.chip} accessible accessibilityLabel={`Your next visit, ${lowerFirst(countdown)}`}>
              <LiveDot color={MINT} size={7} />
              <Text style={styles.chipText}>Your next visit ·</Text>
              <SwapText value={countdown}>
                <Text style={styles.chipText}>{lowerFirst(countdown)}</Text>
              </SwapText>
            </View>
            {checkedIn ? (
              <Badge variant="in-office" dot>
                Checked in
              </Badge>
            ) : null}
          </View>

          <View style={styles.when}>
            <Text style={styles.date} maxFontSizeMultiplier={1.6} accessibilityRole="header">
              {dayLabel(at)}
            </Text>
            <Text style={styles.time}>
              {timeLabel(at)} · {visit.reasonForVisit}
            </Text>
          </View>

          <View style={[styles.facts, large && styles.stacked]}>
            <View style={[styles.fact, styles.clinician]}>
              {!photo ? <Avatar name={visit.provider} size="sm" onSign /> : null}
              <View style={styles.factText}>
                <Text style={styles.factLabel}>With</Text>
                <Text style={styles.factValue}>{visit.provider}</Text>
              </View>
            </View>
            <View style={styles.fact}>
              <Text style={styles.factLabel}>Where</Text>
              <Text style={styles.factValue}>{place}</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <Button
              variant="mint"
              size="lg"
              fullWidth
              onPress={onCheckIn}
              accessibilityLabel={`${primary}: ${visit.reasonForVisit}, ${dayLabel(at)} ${timeLabel(at)}`}
            >
              {primary}
            </Button>
            {onReschedule || directions ? (
              <View style={[styles.secondary, large && styles.stacked]}>
                {onReschedule ? (
                  <Button
                    variant="outlineInverse"
                    size="lg"
                    onPress={onReschedule}
                    style={large ? styles.full : styles.grow}
                  >
                    Reschedule
                  </Button>
                ) : null}
                {directions ? (
                  <Button
                    variant="outlineInverse"
                    size="lg"
                    onPress={onDirections}
                    accessibilityLabel={`Directions to ${visit.location}`}
                    style={large ? styles.full : styles.grow}
                  >
                    Directions
                  </Button>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

/** The hero's place when nothing is booked: a calm white card that teaches the next step. */
export function NoVisitCard({ onBook }: { onBook: () => void }) {
  return (
    <View style={[styles.empty, shadow.sm]}>
      <AreaSign area="frontdesk" size="lg" />
      <Text style={styles.emptyTitle} accessibilityRole="header">
        No visits booked
      </Text>
      <Text style={styles.emptyText}>Book an in-person or video visit in a few taps. It will show up here.</Text>
      <Button size="lg" icon={<Icon name="calendar" size={18} color={colors.textInverse} />} onPress={onBook}>
        Book a visit
      </Button>
    </View>
  );
}

/** Placeholder while the first load is in flight, the hero's shape on the evergreen ground. */
export function NextVisitHeroSkeleton() {
  return (
    <View style={[styles.hero, styles.skeleton]} accessible accessibilityLabel="Loading your next visit">
      <Skeleton width={180} height={28} rounded={radius.full} />
      <Skeleton width="70%" height={38} />
      <Skeleton width="55%" height={18} />
      <Skeleton width="100%" height={52} rounded={radius.full} />
    </View>
  );
}

const styles = StyleSheet.create({
  // The shadow sits on an outer view because iOS drops shadows of clipped views.
  shadow: { borderRadius: radius['2xl'], backgroundColor: colors.primary, ...shadow.lg },
  hero: { borderRadius: radius['2xl'], backgroundColor: colors.primary, overflow: 'hidden' },
  photoFrame: { height: PHOTO_HEIGHT, overflow: 'hidden', backgroundColor: colors.primaryDark },
  // Portrait photos are anchored to the top so the face stays in the frame.
  photo: { position: 'absolute', top: 0, left: 0 },
  body: { padding: space[5], gap: space[5] },
  chipRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space[2] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: space[2],
    minHeight: 30,
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  chipText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.textInverse },
  when: { gap: space[1] },
  date: { ...figure(38), color: colors.textInverse },
  time: { fontFamily: fontFamily.body, fontSize: 18, lineHeight: 24, color: MINT },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space[6], rowGap: space[3] },
  stacked: { flexDirection: 'column' },
  fact: { gap: 2, flexShrink: 1, minWidth: 0 },
  clinician: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  factText: { gap: 2, flexShrink: 1 },
  factLabel: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 17, color: ON_PRIMARY_MUTED },
  factValue: { fontFamily: fontFamily.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.textInverse },
  actions: { gap: space[2] + 2 },
  secondary: { flexDirection: 'row', gap: space[2] + 2 },
  grow: { flexGrow: 1, flexBasis: 0 },
  full: { alignSelf: 'stretch' },
  empty: {
    borderRadius: radius.xl,
    backgroundColor: colors.bgElevated,
    padding: space[6],
    gap: space[3],
    alignItems: 'flex-start',
  },
  emptyTitle: { ...headline(24), color: colors.text },
  emptyText: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 23, color: colors.textSecondary },
  skeleton: { padding: space[5], gap: space[4] },
});
