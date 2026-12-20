import { StyleSheet, View } from 'react-native';
import type { Appointment } from '@careconnect/api-client';
import {
  Avatar,
  Badge,
  Button,
  Icon,
  Text,
  appointmentStatusBadge,
  colors,
  figure,
  fontFamily,
  formatStatusLabel,
  radius,
  shadow,
  space,
  useLargeText,
} from '@careconnect/design-system-native';
import { formatTime } from '../lib/format';
import { clinicianPhoto } from '../lib/photos';

export interface AppointmentCardProps {
  appointment: Appointment;
  onOpen?: () => void;
  /**
   * Stack the layout (date tile above, action full width below). Defaults to
   * on at accessibility text sizes so long text never pushes the action off
   * the card (CC-105).
   */
  stacked?: boolean;
}

/** One visit: a rounded date tile, what and who, its status pill and the action to open it. */
export function AppointmentCard({ appointment: a, onOpen, stacked }: AppointmentCardProps) {
  const large = useLargeText();
  const stack = stacked ?? large;
  const at = new Date(a.scheduledTime);
  const upcoming = a.status === 'prebooked' || a.status === 'in-office';
  const virtual = a.serviceMode === 'virtual';
  const month = at.toLocaleDateString('en-US', { month: 'short' });
  const weekday = at.toLocaleDateString('en-US', { weekday: 'short' });

  return (
    <View style={[styles.card, stack && styles.cardStacked]}>
      <View
        style={[styles.tile, !upcoming && styles.tilePast, stack && styles.tileStacked]}
        accessible
        accessibilityLabel={at.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
      >
        <Text style={[styles.tileSmall, !upcoming && styles.tilePastMuted]}>{month}</Text>
        <Text style={[styles.tileDay, !upcoming && styles.tilePastText]}>{at.getDate()}</Text>
        <Text style={[styles.tileSmall, !upcoming && styles.tilePastMuted]}>{weekday}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text variant="sign" style={styles.time}>
            {formatTime(a.scheduledTime)}
          </Text>
          <Badge variant={appointmentStatusBadge(a.status)} dot>
            {formatStatusLabel(a.status)}
          </Badge>
        </View>
        <Text variant="heading">{a.reasonForVisit}</Text>
        <View style={styles.meta}>
          <Avatar name={a.provider} image={clinicianPhoto(a.provider)} size="sm" />
          <Text variant="caption" tone="secondary" style={styles.metaText}>
            {a.provider}
          </Text>
        </View>
        <View style={styles.meta}>
          <View style={styles.metaIcon}>
            <Icon name={virtual ? 'video' : 'pin'} size={16} color={colors.textSecondary} />
          </View>
          <Text variant="caption" tone="secondary" style={styles.metaText}>
            {virtual ? 'Video visit' : a.location}
          </Text>
        </View>
        {onOpen ? (
          <Button
            variant={upcoming ? 'secondary' : 'ghost'}
            size="sm"
            fullWidth={stack}
            onPress={onOpen}
            accessibilityLabel={`${upcoming ? 'Manage' : 'View'} visit: ${a.reasonForVisit}`}
            style={stack ? styles.actionStacked : upcoming ? styles.action : styles.actionGhost}
          >
            {upcoming ? 'Manage visit' : 'View details'}
          </Button>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space[4],
    padding: space[4],
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.sm,
  },
  cardStacked: { flexDirection: 'column', gap: space[3] },
  tile: {
    width: 60,
    alignSelf: 'flex-start',
    alignItems: 'center',
    paddingVertical: space[2],
    borderRadius: radius.lg,
    backgroundColor: colors.primarySubtle,
  },
  tileStacked: {
    width: undefined,
    flexDirection: 'row',
    gap: space[2],
    paddingHorizontal: space[3],
    alignItems: 'baseline',
  },
  tilePast: { backgroundColor: colors.bgMuted },
  tileSmall: { fontFamily: fontFamily.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.primaryText },
  tileDay: { ...figure(26), color: colors.primary },
  tilePastText: { color: colors.text },
  tilePastMuted: { color: colors.textSecondary },
  body: { flex: 1, gap: space[1] + 2 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[2],
  },
  time: { color: colors.text, fontVariant: ['tabular-nums'] },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  metaIcon: { width: 32, alignItems: 'center' },
  metaText: { flexShrink: 1 },
  action: { marginTop: space[2] },
  actionGhost: { marginTop: space[1], marginLeft: -space[4] },
  actionStacked: { marginTop: space[3] },
});
