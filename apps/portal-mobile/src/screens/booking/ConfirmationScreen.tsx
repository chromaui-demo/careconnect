import { StyleSheet, View } from 'react-native';
import { Button, Icon, Reveal, Screen, Text, colors, radius, shadow, space } from '@careconnect/design-system-native';
import { formatDateTime } from '../../lib/format';

export interface ConfirmationScreenProps {
  scheduledTime?: string;
  provider?: string;
  onViewVisit: () => void;
  onDone: () => void;
}

export function ConfirmationScreen({ scheduledTime, provider, onViewVisit, onDone }: ConfirmationScreenProps) {
  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.body}>
        <Reveal index={0} distance={8}>
          <View style={styles.check} accessibilityElementsHidden importantForAccessibility="no">
            <Icon name="check" size={36} color={colors.primary} strokeWidth={2.5} />
          </View>
        </Reveal>
        <Reveal index={1} style={styles.copy}>
          <Text variant="display" align="center">
            You’re booked.
          </Text>
          {scheduledTime ? (
            <Text variant="heading" align="center" style={styles.when}>
              {formatDateTime(scheduledTime)}
              {provider ? ` with ${provider}` : ''}
            </Text>
          ) : null}
          <Text tone="secondary" align="center">
            Please complete your intake paperwork before your visit.
          </Text>
        </Reveal>
        <Reveal index={2} style={styles.actions}>
          <Button size="lg" fullWidth onPress={onViewVisit}>
            View visit details
          </Button>
          <Button variant="secondary" size="lg" fullWidth onPress={onDone}>
            Back to home
          </Button>
        </Reveal>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: space[4], paddingTop: space[12] },
  copy: { alignItems: 'center', gap: space[3] },
  check: {
    width: 80,
    height: 80,
    borderRadius: radius.full,
    backgroundColor: colors.areaFrontdesk,
    ...shadow.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[2],
  },
  when: { color: colors.text },
  actions: { alignSelf: 'stretch', gap: space[2], marginTop: space[4] },
});
