import { Stack } from 'expo-router';
import { colors } from '@careconnect/design-system-native';
import { BookingProvider } from '../../src/booking/BookingContext';
import { stackHeader } from '../../src/lib/navigation';

// The draft lives as long as the booking modal: dismissing it discards the
// choices, and a new booking starts clean.
export default function BookingLayout() {
  return (
    <BookingProvider>
      <Stack
        screenOptions={{
          ...stackHeader,
          // Each step sets its own large title in the content; the bar keeps
          // only the back chevron so the title isn't said twice.
          headerTitle: '',
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Book a visit' }} />
        <Stack.Screen name="time" options={{ title: 'Choose a time' }} />
        <Stack.Screen name="info" options={{ title: 'Your information' }} />
        <Stack.Screen name="review" options={{ title: 'Review' }} />
        <Stack.Screen name="confirmed" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack>
    </BookingProvider>
  );
}
