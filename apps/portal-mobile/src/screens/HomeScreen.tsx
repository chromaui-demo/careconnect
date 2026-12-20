import { StyleSheet } from 'react-native';
import type {
  Appointment,
  MessageThread,
  PaperworkProgress,
  PortalLabResult,
  RefillRequest,
} from '@careconnect/api-client';
import {
  Avatar,
  Button,
  Icon,
  Logo,
  Reveal,
  Screen,
  Text,
  colors,
  headline,
  space,
} from '@careconnect/design-system-native';
import { CareTeamStrip, careTeamFrom, type CareTeamMember } from '../components/home/CareTeamStrip';
import { CareTimeline } from '../components/home/CareTimeline';
import { NextVisitHero, NextVisitHeroSkeleton, NoVisitCard } from '../components/home/NextVisitHero';
import { QuickActions } from '../components/home/QuickActions';
import { buildTimeline, upcomingVisits, type HomeMedication, type TimelineTarget } from '../lib/homeTimeline';
import { clinicianPhoto } from '../lib/photos';
import type { Now } from '../lib/time';
import { useNow } from '../lib/useNow';

export type HomeDestination = 'book' | 'messages';

export interface HomeScreenProps {
  firstName: string;
  lastName: string;
  /** All of the patient's appointments. Undefined while the first load is in flight (placeholders show). */
  appointments?: Appointment[];
  unreadMessages: number;
  threads?: MessageThread[];
  labResults?: PortalLabResult[];
  /** Intake paperwork for the next in-person visit. */
  paperwork?: PaperworkProgress | null;
  /** Outstanding balance in dollars; null, undefined or 0 leaves it off the timeline. */
  balance?: number | null;
  medications?: HomeMedication[];
  refillRequests?: RefillRequest[];
  /**
   * Clock for the countdown, the Today marker and relative dates. Stories
   * pass a fixed time; the app leaves it unset to follow the real clock.
   */
  now?: Now;
  refreshing?: boolean;
  onRefresh?: () => void;
  onNavigate: (to: HomeDestination) => void;
  onOpenVisit: (id: string) => void;
  onOpenThread: (id: string) => void;
  /** Hero primary action. Defaults to opening the visit, where check-in lives. */
  onCheckIn?: (visit: Appointment) => void;
  onReschedule?: (visit: Appointment) => void;
  onDirections?: (visit: Appointment) => void;
  /** Request a refill of one medication, or (no argument) choose which. */
  onRequestRefill?: (medication?: string) => void;
  onPayBalance?: () => void;
  onSignOut: () => void;
}

/**
 * The patient's home tab, after the approved web home: a greeting with quick
 * actions, the next visit as the evergreen hero, a "Coming up" timeline with a
 * live Today marker, and the care team. Everything time-dependent reads one
 * clock, `now`.
 */
export function HomeScreen({
  firstName,
  lastName,
  appointments,
  unreadMessages,
  threads,
  labResults,
  paperwork,
  balance,
  medications,
  refillRequests,
  now,
  refreshing,
  onRefresh,
  onNavigate,
  onOpenVisit,
  onOpenThread,
  onCheckIn,
  onReschedule,
  onDirections,
  onRequestRefill,
  onPayBalance,
  onSignOut,
}: HomeScreenProps) {
  const current = useNow(now);
  const loading = appointments === undefined;
  const nextVisit = upcomingVisits(appointments)[0];
  const entries = loading
    ? []
    : buildTimeline({ appointments, labResults, threads, paperwork, medications, refillRequests, balance }, current);
  const team = careTeamFrom(appointments, threads, current);
  const canRefill = !!onRequestRefill && (medications ?? []).some((m) => m.status === 'active');

  const onTimeline = (t: TimelineTarget) => {
    if (t.type === 'thread') onOpenThread(t.id);
    else if (t.type === 'visit') onOpenVisit(t.id);
    else if (t.type === 'refill') onRequestRefill?.(t.medication);
    else onPayBalance?.();
  };
  const onMessage = (m: CareTeamMember) => (m.threadId ? onOpenThread(m.threadId) : onNavigate('messages'));

  return (
    <Screen
      band={
        <>
          <Logo size="sm" />
          <Avatar name={`${firstName} ${lastName}`} size="sm" hue="messages" />
        </>
      }
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <Reveal index={0} style={styles.greetingBlock}>
        <Text style={styles.greeting} accessibilityRole="header">
          Hi {firstName}. <Text style={[styles.greeting, styles.greetingSoft]}>Here’s what’s coming up.</Text>
        </Text>
      </Reveal>

      <Reveal index={1} style={styles.quick}>
        <QuickActions
          unreadMessages={unreadMessages}
          canRequestRefill={canRefill}
          onAction={(a) =>
            a === 'book' ? onNavigate('book') : a === 'message' ? onNavigate('messages') : onRequestRefill?.()
          }
        />
      </Reveal>

      <Reveal index={2}>
        {loading ? (
          <NextVisitHeroSkeleton />
        ) : nextVisit ? (
          <NextVisitHero
            visit={nextVisit}
            now={current}
            photo={clinicianPhoto(nextVisit.provider)}
            onCheckIn={() => (onCheckIn ? onCheckIn(nextVisit) : onOpenVisit(nextVisit.id))}
            onReschedule={onReschedule ? () => onReschedule(nextVisit) : undefined}
            onDirections={onDirections ? () => onDirections(nextVisit) : undefined}
          />
        ) : (
          <NoVisitCard onBook={() => onNavigate('book')} />
        )}
      </Reveal>

      <Reveal index={3}>
        <CareTimeline entries={entries} now={current} loading={loading} onAction={onTimeline} revealFrom={4} />
      </Reveal>

      <Reveal index={4}>
        <CareTeamStrip members={team} loading={loading} onMessage={onMessage} onSeeAll={() => onNavigate('messages')} />
      </Reveal>

      <Reveal index={5} style={styles.signOutRow}>
        <Button variant="ghost" icon={<Icon name="signOut" size={18} color={colors.primaryText} />} onPress={onSignOut}>
          Sign out
        </Button>
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greetingBlock: { paddingTop: space[2] },
  greeting: { ...headline(32), lineHeight: 37, color: colors.text },
  greetingSoft: { color: colors.textSecondary },
  quick: { marginTop: -space[2] },
  signOutRow: { alignItems: 'center' },
});
