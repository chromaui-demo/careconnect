import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@careconnect/api-client';
import { Alert, Button, Card, CardContent, Input, Select } from '@careconnect/design-system';
import { PortalPage } from '../components/PortalPage';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/errors';

const REASONS = [
  { value: 'Fever', label: 'Fever' },
  { value: 'Cough and/or congestion', label: 'Cough and/or congestion' },
  { value: 'Throat pain', label: 'Throat pain' },
  { value: 'Back pain', label: 'Back pain' },
  { value: 'Other', label: 'Other' },
];

export function WalkInPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const problems = {
    firstName: firstName.trim() ? undefined : 'Enter a first name.',
    lastName: lastName.trim() ? undefined : 'Enter a last name.',
    phone: phone && phone.replace(/\D/g, '').length < 10 ? 'Enter a 10-digit phone number.' : undefined,
    reason: reason ? undefined : 'Choose a reason for your visit.',
  };
  const shown: Partial<typeof problems> = touched ? problems : {};

  const submit = async () => {
    setTouched(true);
    if (Object.values(problems).some(Boolean) || loading) return;
    setLoading(true);
    setError(null);
    try {
      const appt = await api.walkIn({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        reasonForVisit: reason,
        serviceMode: 'in-person',
        scheduledTime: new Date().toISOString(),
      });
      navigate(`/visits/${appt.id}/paperwork`);
    } catch (e) {
      setError(
        errorMessage(e, 'We couldn’t register your walk-in. Try again, or tell the front desk when you arrive.'),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalPage title="Walk-in registration" subtitle="Register for an urgent care walk-in visit at Main Clinic.">
      <Card padding="lg">
        <CardContent>
          <div className="portal-form">
            <Input
              label="First name"
              autoComplete="given-name"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              error={shown.firstName}
              fullWidth
            />
            <Input
              label="Last name"
              autoComplete="family-name"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              error={shown.lastName}
              fullWidth
            />
            <Input
              label="Phone (optional)"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={shown.phone}
              fullWidth
            />
            <Select
              label="Reason for visit"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              options={[{ value: '', label: 'Select a reason...' }, ...REASONS]}
              error={shown.reason}
              fullWidth
            />
          </div>
        </CardContent>
      </Card>
      {error && (
        <Alert variant="error" title="Walk-in not confirmed" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}
      <div className="portal-actions">
        <Button variant="ghost" onClick={() => navigate('/')}>
          Cancel
        </Button>
        <Button variant="accent" loading={loading} onClick={submit} disabled={!firstName || !lastName}>
          Check in now
        </Button>
      </div>
    </PortalPage>
  );
}
