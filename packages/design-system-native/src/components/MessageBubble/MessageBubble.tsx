import { StyleSheet, View } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily, fontSize, radius, space } from '../../tokens/tokens';

export interface MessageBubbleProps {
  body: string;
  /** Who sent it, as shown above the text, e.g. "You" or "Dr. Raman". */
  sender: string;
  timestamp: string;
  /** Outgoing (patient) messages sit right on evergreen; care team replies sit left on the messages lilac. */
  outgoing?: boolean;
}

export function MessageBubble({ body, sender, timestamp, outgoing }: MessageBubbleProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${sender}, ${timestamp}: ${body}`}
      style={[styles.wrap, outgoing ? styles.wrapOut : styles.wrapIn]}
    >
      <View style={[styles.bubble, outgoing ? styles.outgoing : styles.incoming]}>
        <Text style={[styles.body, outgoing && styles.onPrimary]}>{body}</Text>
      </View>
      <Text style={[styles.meta, outgoing && styles.metaOut]} numberOfLines={1}>
        <Text style={styles.sender}>{sender}</Text> · {timestamp}
      </Text>
    </View>
  );
}

const TAIL = 6;

const styles = StyleSheet.create({
  wrap: { maxWidth: '86%', gap: space[1] },
  wrapIn: { alignSelf: 'flex-start' },
  wrapOut: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubble: { paddingHorizontal: space[4], paddingVertical: space[3], borderRadius: radius.xl - 2 },
  incoming: { backgroundColor: colors.areaMessages, borderTopLeftRadius: TAIL },
  outgoing: { backgroundColor: colors.primary, borderTopRightRadius: TAIL },
  body: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.areaMessagesInk, lineHeight: 23 },
  onPrimary: { color: colors.textInverse },
  meta: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: 16,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
    paddingHorizontal: space[1],
  },
  metaOut: { textAlign: 'right' },
  sender: { fontFamily: fontFamily.bodyMedium, color: colors.textSecondary },
});
