import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LoginScreen, PageLoading, DESIGN_SYSTEM_VERSION } from '@careconnect/design-system';
import lobbyPhoto from '../assets/photos/clinic-lobby.jpg';
import { useAuth } from '../context/AuthContext';
import { version as portalVersion } from '../../package.json';

// Seeded demo account, prefilled in every build so people sign in without knowing the password.
// The password field holds a stand-in, never the real password: submitting the form unchanged asks
// the API to sign in to the demo account, which checks it still has the environment's seeded
// password. The field cannot be revealed. Typing a password signs in as usual.
const DEMO_EMAIL = 'alice.smith@se-tools.net';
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

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const demo = password === DEMO_PASSWORD_STAND_IN;
    try {
      if (demo && email === DEMO_EMAIL) await demoLogin(email);
      else if (demo) throw new Error('Enter the password for this account.');
      else await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
      if (demo) setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoginScreen
      className="portal-login"
      productName="CareConnect"
      productLabel="Patient portal"
      headline="Your visits, results and care team,"
      headlineHighlight="in one place."
      description="Book a visit, see test results, message your care team, refill medications and pay bills."
      image={{ src: lobbyPhoto, alt: 'A bright, quiet clinic lounge with sofas, plants and tall windows' }}
      formTitle="Sign in"
      formSubtitle="Use the email address you gave the clinic."
      email={email}
      onEmailChange={setEmail}
      password={password}
      onPasswordChange={(next) => setPassword((current) => typedPassword(current, next))}
      passwordRevealable={false}
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
      emailPlaceholder={DEMO_EMAIL}
      demoHint={DEMO_EMAIL}
      footerNote="Demo environment — se-tools.net"
      appVersion={portalVersion}
      designSystemVersion={DESIGN_SYSTEM_VERSION}
    />
  );
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoading label="Checking session…" />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
