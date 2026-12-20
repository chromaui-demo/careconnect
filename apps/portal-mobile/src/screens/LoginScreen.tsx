import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Alert,
  Button,
  Logo,
  Reveal,
  Text,
  TextField,
  colors,
  headline,
  radius,
  shadow,
  space,
} from '@careconnect/design-system-native';
import { clinicLobby } from '../lib/photos';

export interface LoginScreenProps {
  email: string;
  password: string;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSubmit: () => void;
  error?: string;
  loading?: boolean;
  /** Shown under the form in development builds. */
  demoHint?: string;
  appVersion: string;
  designSystemVersion: string;
}

export function LoginScreen({
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  error,
  loading,
  demoHint,
  appVersion,
  designSystemVersion,
}: LoginScreenProps) {
  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safe}>
            <View style={styles.top}>
              <Logo size="md" />
              <Reveal index={0} style={styles.hero}>
                <Text style={styles.headline} accessibilityRole="header">
                  Your care, all in one place.
                </Text>
                <Text tone="secondary" style={styles.lede}>
                  See your visits and results, message your care team, and book care when you need it.
                </Text>
              </Reveal>
              <Reveal index={1} style={styles.photoFrame}>
                <Image
                  source={clinicLobby}
                  style={styles.photo}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              </Reveal>
            </View>

            <Reveal index={2} style={styles.form}>
              <Text variant="title">Sign in</Text>
              {error ? <Alert tone="error">{error}</Alert> : null}
              <TextField
                label="Email"
                value={email}
                onChangeText={onEmailChange}
                placeholder="you@example.com"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="username"
              />
              <TextField
                label="Password"
                value={password}
                onChangeText={onPasswordChange}
                secureTextEntry
                autoComplete="password"
                textContentType="password"
                onSubmitEditing={onSubmit}
                returnKeyType="go"
              />
              <Button size="lg" fullWidth loading={loading} disabled={!email || !password} onPress={onSubmit}>
                Sign in
              </Button>
              {demoHint ? (
                <Text variant="caption" tone="secondary" align="center">
                  Demo: {demoHint}
                </Text>
              ) : null}
            </Reveal>

            <Text variant="caption" tone="muted" align="center" style={styles.versions}>
              Portal app v{appVersion} · Design system native v{designSystemVersion}
            </Text>
          </SafeAreaView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },
  safe: { flexGrow: 1, paddingHorizontal: space[5], paddingTop: space[4], paddingBottom: space[4], gap: space[6] },
  top: { gap: space[6] },
  hero: { gap: space[3] },
  headline: { ...headline(34), color: colors.text },
  lede: { maxWidth: 360 },
  photoFrame: { height: 168, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.bgMuted },
  photo: { width: '100%', height: '100%' },
  form: {
    gap: space[4],
    padding: space[5],
    backgroundColor: colors.bgElevated,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.sm,
  },
  versions: { fontVariant: ['tabular-nums'], marginTop: 'auto' },
});
