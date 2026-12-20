import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LoginScreen, PageLoading, DESIGN_SYSTEM_VERSION } from '@careconnect/design-system';
import { useAuth } from '../context/AuthContext';
import { version as ehrVersion } from '../../package.json';
// Licensed stand-in photo; provenance in clinic-lobby.jpg.json beside it.
import clinicLobby from '../assets/photos/clinic-lobby.jpg';

// Seeded demo account, prefilled in every build so the team only needs the password.
// The password stays dev-only: deployed environments set their own SEEDED_PASSWORD.
const DEMO_EMAIL = 'admin@se-tools.net';

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(import.meta.env.DEV ? 'CareConnect1!' : '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/visits" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/visits');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Check your email and password, then try again.');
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
      onPasswordChange={setPassword}
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
      submitLabel="Sign in"
      emailPlaceholder={DEMO_EMAIL}
      demoHint={import.meta.env.DEV ? `${DEMO_EMAIL} / CareConnect1!` : DEMO_EMAIL}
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
