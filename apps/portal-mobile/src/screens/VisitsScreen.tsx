import { StyleSheet, View } from 'react-native';
import type { Appointment } from '@careconnect/api-client';
import {
  Alert,
  Avatar,
  Button,
  EmptyState,
  Icon,
  Logo,
  Reveal,
  Screen,
  SkeletonCard,
  Text,
  colors,
  space,
} from '@careconnect/design-system-native';
import { AppointmentCard } from '../components/AppointmentCard';

export interface VisitsScreenProps {
  appointments: Appointment[];
  loading?: boolean;
  error?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
  onOpenVisit: (id: string) => void;
  onBook: () => void;
  /** Shown in the top bar avatar. */
  patientName?: string;
}

export const isUpcoming = (a: Appointment) => a.status === 'prebooked' || a.status === 'in-office';

function VisitGroup({
  title,
  visits,
  startIndex,
  onOpenVisit,
}: {
  title: string;
  visits: Appointment[];
  startIndex: number;
  onOpenVisit?: (id: string) => void;
}) {
  return (
    <View style={styles.group}>
      <Text variant="heading">{title}</Text>
      {visits.map((a, i) => (
        <Reveal key={a.id} index={startIndex + i}>
          <AppointmentCard appointment={a} onOpen={onOpenVisit ? () => onOpenVisit(a.id) : undefined} />
        </Reveal>
      ))}
    </View>
  );
}

/** "2 upcoming · 3 past" — counts as a sentence, not a row of metric tiles. */
function summary(upcoming: number, past: number): string {
  if (upcoming === 0 && past === 0) return 'Your appointments will show up here.';
  const parts = [`${upcoming} upcoming`];
  if (past > 0) parts.push(`${past} past`);
  return parts.join(' · ');
}

export function VisitsScreen({
  appointments,
  loading,
  error,
  refreshing,
  onRefresh,
  onOpenVisit,
  onBook,
  patientName,
}: VisitsScreenProps) {
  const band = (
    <>
      <Logo size="sm" />
      {patientName ? <Avatar name={patientName} size="sm" hue="messages" /> : null}
    </>
  );
  if (loading)
    return (
      <Screen band={band} title="Visits" subtitle="Loading your appointments…">
        <View style={styles.group} accessible accessibilityRole="progressbar" accessibilityLabel="Loading your visits…">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      </Screen>
    );

  // Soonest upcoming visit first; past visits newest first, the way people look back.
  const upcoming = appointments
    .filter(isUpcoming)
    .sort((a, b) => Date.parse(a.scheduledTime) - Date.parse(b.scheduledTime));
  const past = appointments
    .filter((a) => !isUpcoming(a))
    .sort((a, b) => Date.parse(b.scheduledTime) - Date.parse(a.scheduledTime));

  return (
    <Screen
      band={band}
      title="Visits"
      subtitle={summary(upcoming.length, past.length)}
      headerAction={
        <Button size="sm" icon={<Icon name="plus" size={16} color={colors.textInverse} />} onPress={onBook}>
          Book
        </Button>
      }
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {error ? <Alert tone="error">{error}</Alert> : null}
      {upcoming.length > 0 ? (
        <VisitGroup title="Upcoming" visits={upcoming} startIndex={0} onOpenVisit={onOpenVisit} />
      ) : (
        <EmptyState
          icon="calendar"
          title="No upcoming visits"
          description="Book in-person or virtual care in a few taps."
          action={<Button onPress={onBook}>Book a visit</Button>}
        />
      )}
      {past.length > 0 ? (
        <VisitGroup title="Past visits" visits={past} startIndex={upcoming.length} onOpenVisit={onOpenVisit} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: space[3] },
});
