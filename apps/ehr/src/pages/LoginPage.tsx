import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LoginScreen, PageLoading, DESIGN_SYSTEM_VERSION } from '@careconnect/design-system';
import { useAuth } from '../context/AuthContext';
import { version as ehrVersion } from '../../package.json';
// Licensed stand-in photo; provenance in clinic-lobby.jpg.json beside it.
import clinicLobby from '../assets/photos/clinic-lobby.jpg';

// Seeded demo account, prefilled in every build so people sign in without knowing the password.
// The password field holds a stand-in, never the real password: submitting the form unchanged asks
// the API to sign in to the demo account, which checks it still has the environment's seeded
// password. The field cannot be revealed. Typing a password signs in as usual.
const DEMO_EMAIL = 'admin@se-tools.net';
const DEMO_PASSWORD_STAND_IN = 'demo-sign-in';

/** What the password field holds after an edit: typing over the stand-in starts a fresh password. */
function typedPassword(current: string, next: string): string {
  if (current !== DEMO_PASSWORD_STAND_IN) return next;
  if (next.startsWith(DEMO_PASSWORD_STAND_IN)) return next.slice(DEMO_PASSWORD_STAND_IN.length);
  if (next.endsWith(DEMO_PASSWORD_STAND_IN)) return next.slice(0, -DEMO_PASSWORD_STAND_IN.length);
  if (DEMO_PASSWORD_STAND_IN.startsWith(next)) return '';
  return next;
}

export function LoginPage() {
  const { login, demoLogin, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD_STAND_IN);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/visits" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const demo = password === DEMO_PASSWORD_STAND_IN;
    try {
      if (demo && email === DEMO_EMAIL) await demoLogin(email);
      else if (demo) throw new Error('Enter the password for this account.');
      else await login(email, password);
      navigate('/visits');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Check your email and password, then try again.');
      if (demo) setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoginScreen
      className="ehr-login"
      primaryHeading="form"
      productName="CareConnect"
      productLabel="Clinic staff EHR"
      headline="Your clinic day, in one place."
      description="Tracking board, charts, orders, labs and billing for clinic staff."
      formTitle="Sign in to CareConnect EHR"
      formSubtitle="Use your clinic staff account."
      email={email}
      onEmailChange={setEmail}
      password={password}
      onPasswordChange={(next) => setPassword((current) => typedPassword(current, next))}
      passwordRevealable={false}
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
      submitLabel="Sign in"
      emailPlaceholder={DEMO_EMAIL}
      demoHint={DEMO_EMAIL}
      footerNote="Demo environment — se-tools.net"
      appVersion={ehrVersion}
      designSystemVersion={DESIGN_SYSTEM_VERSION}
      image={{ src: clinicLobby, alt: 'A bright, quiet clinic lounge with sofas, plants and tall windows' }}
    />
  );
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoading label="Checking session…" />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
