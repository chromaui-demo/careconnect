import { StyleSheet, View } from 'react-native';
import type { MessageThread } from '@careconnect/api-client';
import {
  Alert,
  Avatar,
  Badge,
  Card,
  EmptyState,
  ListRow,
  Logo,
  Reveal,
  ScaledText,
  Screen,
  SkeletonCard,
  colors,
  fontFamily,
  space,
} from '@careconnect/design-system-native';
import { formatDate } from '../lib/format';
import { clinicianPhoto } from '../lib/photos';
import { toDate, type Now } from '../lib/time';

export interface MessagesScreenProps {
  threads: MessageThread[];
  loading?: boolean;
  error?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
  onOpenThread: (id: string) => void;
  /**
   * The date that decides whether a thread's date needs its year ("Dec 15" this
   * year, "Dec 15, 2025" before). Stories pass a fixed value; the app leaves it unset.
   */
  now?: Now;
}

/** "Dec 15" for this year, "Dec 15, 2025" for an older thread: short enough to share a line with the badge. */
function threadDate(iso: string, now: Date): string {
  const d = new Date(iso);
  if (d.getFullYear() !== now.getFullYear()) return formatDate(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function MessagesScreen({
  threads,
  loading,
  error,
  refreshing,
  onRefresh,
  onOpenThread,
  now,
}: MessagesScreenProps) {
  const today = toDate(now);
  const unread = threads.reduce((n, t) => n + t.unreadCount, 0);
  if (loading)
    return (
      <Screen band={<Logo size="sm" />} title="Messages" subtitle="Secure messaging with your care team">
        <View style={styles.loading} accessible accessibilityRole="progressbar" accessibilityLabel="Loading messages…">
          <SkeletonCard plate={false} />
          <SkeletonCard plate={false} />
          <SkeletonCard plate={false} />
        </View>
      </Screen>
    );
  return (
    <Screen
      band={<Logo size="sm" />}
      title="Messages"
      subtitle={unread > 0 ? `${unread} new from your care team` : 'Secure messaging with your care team'}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {error ? <Alert tone="error">{error}</Alert> : null}
      {threads.length === 0 && !error ? (
        <EmptyState
          icon="message"
          title="No messages yet"
          description="Send a secure message to your provider about care questions, refills, or follow-up."
        />
      ) : (
        <Reveal>
          <Card padding="none">
            {threads.map((t, i) => (
              <ListRow
                key={t.id}
                leading={<Avatar name={t.providerName} image={clinicianPhoto(t.providerName)} size="md" />}
                overline={t.providerName}
                meta={
                  <>
                    <ScaledText style={styles.date} maxFontSizeMultiplier={1.6}>
                      {threadDate(t.updatedAt, today)}
                    </ScaledText>
                    {t.unreadCount > 0 ? <Badge variant="info">{`${t.unreadCount} new`}</Badge> : null}
                  </>
                }
                accessibilityLabel={[
                  t.providerName,
                  formatDate(t.updatedAt),
                  t.unreadCount > 0 ? `${t.unreadCount} new` : null,
                  t.subject,
                  t.lastPreview,
                ]
                  .filter(Boolean)
                  .join(', ')}
                title={t.subject}
                subtitle={t.lastPreview}
                onPress={() => onOpenThread(t.id)}
                last={i === threads.length - 1}
              />
            ))}
          </Card>
        </Reveal>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { gap: space[3] },
  date: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
});
