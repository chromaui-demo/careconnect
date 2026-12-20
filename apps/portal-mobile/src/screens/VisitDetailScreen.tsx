import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Appointment, PaperworkProgress } from '@careconnect/api-client';
import {
  AreaSign,
  Avatar,
  Badge,
  Button,
  Card,
  Icon,
  ListRow,
  LoadingState,
  Screen,
  Text,
  appointmentStatusBadge,
  colors,
  formatStatusLabel,
  fontFamily,
  radius,
  space,
} from '@careconnect/design-system-native';
import { formatDateTime } from '../lib/format';
import { clinicianPhoto } from '../lib/photos';

/** The small avatar's diameter: the widest thing that leads a row here. */
const LEAD_WIDTH = 32;

export type VisitAction = 'check-in' | 'cancel';

export interface VisitDetailScreenProps {
  appointment: Appointment | null;
  paperwork?: PaperworkProgress | null;
  /** The action currently in flight, to show its button as loading. */
  pending?: VisitAction | null;
  onAction: (action: VisitAction) => void;
}

/**
 * Every row's leading icon, avatar or step marker sits in one fixed-width slot
 * (the small avatar's width), so the text column lines up down the screen.
 */
function Lead({ children }: { children: ReactNode }) {
  return <View style={styles.lead}>{children}</View>;
}

export function VisitDetailScreen({ appointment: appt, paperwork, pending, onAction }: VisitDetailScreenProps) {
  if (!appt) return <LoadingState label="Loading visit…" />;

  const isVirtual = appt.serviceMode === 'virtual';
  const prebooked = appt.status === 'prebooked';
  const canCheckIn = prebooked && !isVirtual;

  return (
    <Screen edges={['left', 'right']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <AreaSign area="clinical" variant="tag" size="sm" label={isVirtual ? 'Virtual care' : 'In-person visit'} />
          <Badge variant={appointmentStatusBadge(appt.status)} dot>
            {formatStatusLabel(appt.status)}
          </Badge>
        </View>
        <Text variant="display">{appt.reasonForVisit}</Text>
      </View>

      <Card padding="none">
        <ListRow
          leading={
            <Lead>
              <Icon name="clock" size={20} color={colors.textSecondary} />
            </Lead>
          }
          title={formatDateTime(appt.scheduledTime)}
          subtitle="When"
        />
        <ListRow
          leading={
            <Lead>
              <Avatar name={appt.provider} image={clinicianPhoto(appt.provider)} size="sm" />
            </Lead>
          }
          title={appt.provider}
          subtitle="Clinician"
        />
        <ListRow
          leading={
            <Lead>
              <Icon name={isVirtual ? 'video' : 'pin'} size={20} color={colors.textSecondary} />
            </Lead>
          }
          title={isVirtual ? 'Video visit' : appt.location}
          subtitle={isVirtual ? 'Join from this app' : 'Location'}
          last
        />
      </Card>

      {paperwork && !paperwork.complete && prebooked ? (
        <Card tone="warning" padding="lg">
          <View style={styles.callout}>
            <Text weight="600">
              Intake paperwork: {paperwork.completed} of {paperwork.total} done
            </Text>
            <View
              style={styles.track}
              accessible
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: paperwork.percent }}
            >
              <View style={[styles.trackFill, { width: `${paperwork.percent}%` }]} />
            </View>
            <Text style={styles.calloutText}>Complete all forms before your visit for faster check-in.</Text>
          </View>
        </Card>
      ) : null}
      {paperwork?.complete ? (
        <Card tone="success">
          <View style={styles.doneRow}>
            <Icon name="check" size={20} color={colors.successText} strokeWidth={2.5} />
            <Text weight="600">All intake paperwork complete</Text>
          </View>
        </Card>
      ) : null}

      {paperwork ? (
        <View style={styles.group}>
          <Text variant="heading">Paperwork</Text>
          <Card padding="none">
            {paperwork.steps.map((s, i) => (
              <ListRow
                key={s.id}
                leading={
                  <Lead>
                    <View style={[styles.stepPlate, s.completed && styles.stepPlateDone]}>
                      {s.completed ? (
                        <Icon name="check" size={16} color={colors.textInverse} strokeWidth={2.5} />
                      ) : null}
                    </View>
                  </Lead>
                }
                title={s.title}
                subtitle={s.completed ? 'Done' : 'To do'}
                last={i === paperwork.steps.length - 1}
              />
            ))}
          </Card>
        </View>
      ) : null}

      {prebooked ? (
        <View style={styles.actions}>
          {canCheckIn ? (
            <Button
              size="lg"
              fullWidth
              loading={pending === 'check-in'}
              disabled={!!pending}
              onPress={() => onAction('check-in')}
            >
              Check in
            </Button>
          ) : null}
          <Button
            variant={canCheckIn ? 'ghost' : 'secondary'}
            fullWidth
            loading={pending === 'cancel'}
            disabled={!!pending}
            onPress={() => onAction('cancel')}
          >
            Cancel visit
          </Button>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[3] },
  lead: { width: LEAD_WIDTH, alignItems: 'center', justifyContent: 'center' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[2],
  },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  stepPlate: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPlateDone: { backgroundColor: colors.success, borderColor: colors.success },
  callout: { gap: space[3] },
  calloutText: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.warningText },
  track: { height: 8, borderRadius: radius.full, backgroundColor: 'rgba(122,82,0,0.14)', overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.warningText },
  group: { gap: space[3] },
  actions: { gap: space[2] },
});
