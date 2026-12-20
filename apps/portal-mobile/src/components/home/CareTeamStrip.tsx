import { Pressable, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Animated from 'react-native-reanimated';
import type { Appointment, MessageThread } from '@careconnect/api-client';
import {
  Avatar,
  Icon,
  Skeleton,
  Text,
  colors,
  fontFamily,
  headline,
  radius,
  shadow,
  space,
  usePressScale,
} from '@careconnect/design-system-native';
import { isUpcomingVisit, latestThreadWith } from '../../lib/homeTimeline';
import { clinicianPhoto } from '../../lib/photos';
import { toDate, type Now } from '../../lib/time';

export interface CareTeamMember {
  name: string;
  photo?: ImageSourcePropType;
  /** A short fact from the patient's own record, e.g. "Next visit Oct 14". */
  note: string;
  /** The latest thread with them; Message opens it, else the inbox. */
  threadId?: string;
}

export interface CareTeamStripProps {
  members: CareTeamMember[];
  loading?: boolean;
  onMessage: (member: CareTeamMember) => void;
  /** Opens the inbox. */
  onSeeAll?: () => void;
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const isClinician = (name: string) => /^dr\.?\s/i.test(name);
const MAX = 6;

/**
 * The clinicians in the patient's own record: whoever they are booked with
 * (soonest first), then whoever they saw or messaged most recently. Names
 * that are not a clinician ("Care team — Main Clinic") are left out.
 */
export function careTeamFrom(
  appointments: Appointment[] = [],
  threads: MessageThread[] = [],
  now?: Now,
): CareTeamMember[] {
  const from = toDate(now).getTime();
  const seen = new Map<string, CareTeamMember & { rank: number }>();
  const add = (name: string, note: string, rank: number) => {
    const key = name.trim().toLowerCase();
    if (!isClinician(name) || seen.has(key)) return;
    seen.set(key, {
      name,
      photo: clinicianPhoto(name),
      note,
      threadId: latestThreadWith(threads, name)?.id,
      rank,
    });
  };
  const upcoming = appointments.filter(isUpcomingVisit).sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  upcoming.forEach((a, i) => add(a.provider, `Next visit ${shortDate(a.scheduledTime)}`, i));
  const recent = [
    ...appointments
      .filter((a) => a.status === 'completed' && new Date(a.scheduledTime).getTime() <= from)
      .map((a) => ({ name: a.provider, at: a.scheduledTime, note: `Seen ${shortDate(a.scheduledTime)}` })),
    ...threads.map((t) => ({ name: t.providerName, at: t.updatedAt, note: `Messaged ${shortDate(t.updatedAt)}` })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  recent.forEach((r, i) => add(r.name, r.note, 100 + i));
  return [...seen.values()]
    .sort((a, b) => a.rank - b.rank)
    .slice(0, MAX)
    .map(({ rank: _rank, ...m }) => m);
}

function MemberCard({ member, onMessage }: { member: CareTeamMember; onMessage: () => void }) {
  const press = usePressScale();
  return (
    <View style={styles.cardShadow}>
      <View style={styles.card}>
        <Avatar name={member.name} image={member.photo} size="lg" />
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={2}>
            {member.name}
          </Text>
          <Text style={styles.note} numberOfLines={2}>
            {member.note}
          </Text>
        </View>
        <Animated.View style={[styles.messageWrap, press.style]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Message ${member.name}`}
            onPress={onMessage}
            onPressIn={press.handlers.onPressIn}
            onPressOut={press.handlers.onPressOut}
            hitSlop={8}
            style={({ pressed }) => [styles.message, pressed && styles.messagePressed]}
          >
            <Icon name="message" size={16} color={colors.primaryText} />
            <Text style={styles.messageText}>Message</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

/** "Your care team": a horizontal strip of clinician cards with photo avatars and a Message action each. */
export function CareTeamStrip({ members, loading, onMessage, onSeeAll }: CareTeamStripProps) {
  if (!loading && members.length === 0) return null;
  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Text style={styles.heading} accessibilityRole="header">
          Your care team
        </Text>
        {onSeeAll ? (
          <Pressable accessibilityRole="link" onPress={onSeeAll} hitSlop={12}>
            <Text style={styles.link}>All messages</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.strip}
        accessibilityLabel="Your care team"
      >
        {loading
          ? [0, 1, 2].map((i) => (
              <View key={i} style={[styles.card, styles.cardShadow]}>
                <Skeleton width={56} height={56} rounded={28} />
                <Skeleton width="80%" height={14} />
                <Skeleton width="60%" height={12} />
              </View>
            ))
          : members.map((m) => <MemberCard key={m.name} member={m} onMessage={() => onMessage(m)} />)}
      </ScrollView>
    </View>
  );
}

const CARD_W = 156;

const styles = StyleSheet.create({
  root: { gap: space[3] },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] },
  heading: { ...headline(20), color: colors.text, flexShrink: 1 },
  link: { fontFamily: fontFamily.bodySemibold, fontSize: 14, lineHeight: 18, color: colors.primaryText },
  // Bleed to the screen edges so cards scroll out from under the padding.
  bleed: { marginHorizontal: -space[5] },
  strip: { paddingHorizontal: space[5], paddingTop: space[1], paddingBottom: space[3], gap: space[3] },
  cardShadow: { borderRadius: radius.lg, backgroundColor: colors.bgElevated, ...shadow.sm },
  card: {
    width: CARD_W,
    borderRadius: radius.lg,
    backgroundColor: colors.bgElevated,
    padding: space[4],
    gap: space[3],
    flexGrow: 1,
  },
  text: { gap: 2, flexGrow: 1 },
  name: { fontFamily: fontFamily.bodySemibold, fontSize: 15, lineHeight: 20, color: colors.text },
  note: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  messageWrap: { alignSelf: 'flex-start' },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1] + 2,
    minHeight: 32,
    paddingHorizontal: space[3],
    borderRadius: radius.full,
    backgroundColor: colors.primarySubtle,
  },
  messagePressed: { backgroundColor: colors.areaFrontdesk },
  messageText: { fontFamily: fontFamily.bodySemibold, fontSize: 14, lineHeight: 18, color: colors.primaryText },
});
