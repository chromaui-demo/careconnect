import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import {
  api,
  type Appointment,
  type MessageThread,
  type PaperworkProgress,
  type PortalLabResult,
  type PortalMedication,
  type RefillRequest,
} from '@careconnect/api-client';
import { useAuth } from '../../src/auth/AuthContext';
import { money, upcomingVisits } from '../../src/lib/homeTimeline';
import { HomeScreen } from '../../src/screens/HomeScreen';

const mapsUrl = (place: string) => {
  const q = encodeURIComponent(place);
  return Platform.OS === 'ios' ? `https://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`;
};

export default function HomeRoute() {
  const router = useRouter();
  const { user, logout } = useAuth();
  // Undefined until the first response: the screen shows placeholders.
  const [appointments, setAppointments] = useState<Appointment[] | undefined>(undefined);
  const [unread, setUnread] = useState(0);
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [labResults, setLabResults] = useState<PortalLabResult[]>([]);
  const [paperwork, setPaperwork] = useState<PaperworkProgress | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [medications, setMedications] = useState<PortalMedication[]>([]);
  const [refillRequests, setRefillRequests] = useState<RefillRequest[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Refetch on focus so a visit booked in the modal, or a reply read in the
  // inbox, shows up on return. Each section fails on its own: one endpoint
  // being down leaves that part out rather than blanking the whole screen.
  const load = useCallback(() => {
    const visits = api
      .getAppointments()
      .then((all) => {
        setAppointments(all);
        // Intake paperwork belongs to the next in-person visit.
        const next = upcomingVisits(all)[0];
        if (!next || next.serviceMode === 'virtual' || next.status !== 'prebooked') return setPaperwork(null);
        return api
          .getPaperwork(next.id)
          .then(setPaperwork)
          .catch(() => setPaperwork(null));
      })
      .catch(() => setAppointments([]));
    const rest = [
      api.portal
        .getMessagesUnreadCount()
        .then((r) => setUnread(r.count))
        .catch(() => setUnread(0)),
      api.portal
        .getMessages()
        .then(setThreads)
        .catch(() => setThreads([])),
      api.portal
        .getLabResults()
        .then(setLabResults)
        .catch(() => setLabResults([])),
      api.portal
        .getBilling()
        .then((b) => setBalance(b.balance))
        .catch(() => setBalance(null)),
      api.portal
        .getMedications()
        .then((m) => setMedications(m.filter((x) => x.status === 'active')))
        .catch(() => setMedications([])),
      api.portal
        .getRefillRequests()
        .then(setRefillRequests)
        .catch(() => setRefillRequests([])),
    ];
    return Promise.all([visits, ...rest]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user) return null;

  const payBalance = () => {
    if (balance == null || balance <= 0) return;
    const amount = money(balance);
    Alert.alert('Pay balance', `Pay your ${amount} balance now?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: `Pay ${amount}`,
        onPress: () =>
          api.portal
            .payBill({ amount: balance })
            .then((r) => setBalance(r.balance))
            .catch((e) => Alert.alert('Payment didn’t go through', e instanceof Error ? e.message : 'Try again.')),
      },
    ]);
  };

  const sendRefill = (med: PortalMedication) =>
    api.portal
      .requestRefill({
        medication: med.medication,
        dosage: med.dosage,
        pharmacy: med.pharmacy,
        erxOrderId: med.source === 'erx' ? med.id : undefined,
      })
      .then(() => {
        Alert.alert('Refill requested', `Your care team will review the ${med.medication} refill.`);
        return api.portal.getRefillRequests().then(setRefillRequests);
      })
      .catch((e) => Alert.alert('Refill didn’t go through', e instanceof Error ? e.message : 'Try again.'));

  const requestRefill = (name?: string) => {
    const pending = new Set(refillRequests.filter((r) => r.status === 'pending').map((r) => r.medication));
    const open = medications.filter((m) => !pending.has(m.medication));
    const chosen = name ? open.filter((m) => m.medication === name) : open;
    if (chosen.length === 0) {
      Alert.alert('Nothing to refill', 'Refills for your active medications are already with your care team.');
      return;
    }
    if (chosen.length === 1) {
      const med = chosen[0];
      Alert.alert('Request refill', `Ask your care team to refill ${med.medication} ${med.dosage}?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Request refill', onPress: () => sendRefill(med) },
      ]);
      return;
    }
    // Android alerts hold three buttons at most: offer the first two medications and Cancel.
    Alert.alert('Request refill', 'Which medication do you need refilled?', [
      ...chosen.slice(0, 2).map((med) => ({ text: med.medication, onPress: () => sendRefill(med) })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  return (
    <HomeScreen
      firstName={user.firstName}
      lastName={user.lastName}
      appointments={appointments}
      unreadMessages={unread}
      threads={threads}
      labResults={labResults}
      paperwork={paperwork}
      balance={balance}
      medications={medications}
      refillRequests={refillRequests}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}
      onOpenVisit={(id) => router.push(`/visits/${id}`)}
      onOpenThread={(id) => router.push(`/messages/${id}`)}
      // Check-in and changes to a booking live on the visit screen.
      onCheckIn={(v) => router.push(`/visits/${v.id}`)}
      onReschedule={(v) => router.push(`/visits/${v.id}`)}
      onDirections={(v) => {
        Linking.openURL(mapsUrl(v.location)).catch(() =>
          Alert.alert('Couldn’t open maps', `Search for “${v.location}” in your maps app.`),
        );
      }}
      onRequestRefill={requestRefill}
      onPayBalance={payBalance}
      onNavigate={(to) => router.push(to === 'book' ? '/book' : '/messages')}
      onSignOut={logout}
    />
  );
}
