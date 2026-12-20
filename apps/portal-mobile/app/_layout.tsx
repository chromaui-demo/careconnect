import '../src/lib/config';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingState, colors } from '@careconnect/design-system-native';
import { AuthProvider, useAuth } from '../src/auth/AuthContext';
import { useCareConnectFonts } from '../src/lib/fonts';
import { stackHeader } from '../src/lib/navigation';

const StorybookUI: import('react').ComponentType | null =
  process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true' ? require('../.rnstorybook').default : null;

// Keep the splash screen up until Figtree has loaded, so the first frame is set in the brand face.
SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Routes are guarded with Stack.Protected, as expo-router recommends: signed
 * out, only the login screen exists; signed in, everything else does. When
 * `user` changes the router moves to the first screen that is allowed, so the
 * navigator stays mounted. (Swapping the Stack for a <Redirect> unmounted the
 * navigator on every sign-in and looped on web with "Maximum update depth
 * exceeded".)
 */
function AuthGate() {
  const { user, loading } = useAuth();
  const signedIn = !!user;

  if (loading) return <LoadingState label="Checking session…" />;

  return (
    <Stack
      screenOptions={{
        // Light headers on the page ground: ink titles, evergreen back chevron.
        ...stackHeader,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Like the booking steps, these screens set their large title in the content (the visit
            reason, the thread subject), so the bar keeps only the back chevron. */}
        <Stack.Screen name="visits/[id]" options={{ title: 'Visit', headerTitle: '' }} />
        <Stack.Screen name="messages/[threadId]" options={{ title: 'Conversation', headerTitle: '' }} />
        <Stack.Screen name="book" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

function App() {
  const fontsReady = useCareConnectFonts();
  useEffect(() => {
    if (fontsReady) SplashScreen.hideAsync().catch(() => {});
  }, [fontsReady]);
  if (!fontsReady) return null;
  return (
    <SafeAreaProvider>
      {/* Every top edge is the light page ground, so status-bar content is dark. */}
      <StatusBar style="dark" />
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  if (StorybookUI) return <StorybookUI />;
  return <App />;
}
