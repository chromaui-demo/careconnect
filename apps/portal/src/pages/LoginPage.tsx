import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LoginScreen, PageLoading, DESIGN_SYSTEM_VERSION } from '@careconnect/design-system';
import lobbyPhoto from '../assets/photos/clinic-lobby.jpg';
import { useAuth } from '../context/AuthContext';
import { version as portalVersion } from '../../package.json';

// Seeded demo account, prefilled in every build so the team only needs the password.
// The password stays dev-only: deployed environments set their own SEEDED_PASSWORD.
const DEMO_EMAIL = 'alice.smith@se-tools.net';

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(import.meta.env.DEV ? 'CareConnect1!' : '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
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
      onPasswordChange={setPassword}
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
      emailPlaceholder={DEMO_EMAIL}
      demoHint={import.meta.env.DEV ? `${DEMO_EMAIL} / CareConnect1!` : DEMO_EMAIL}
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
