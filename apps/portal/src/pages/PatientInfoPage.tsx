import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, CardContent, DatePicker, Input } from '@careconnect/design-system';
import { PortalPage } from '../components/PortalPage';
import { StepIndicator } from '../components/StepIndicator';
import { useAuth } from '../context/AuthContext';

type Field = 'firstName' | 'lastName' | 'dob' | 'phone' | 'email';
type Errors = Partial<Record<Field, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(v: Record<Field, string>): Errors {
  const e: Errors = {};
  if (!v.firstName.trim()) e.firstName = 'Enter a first name.';
  if (!v.lastName.trim()) e.lastName = 'Enter a last name.';
  if (!v.dob) e.dob = 'Enter a date of birth.';
  else if (new Date(`${v.dob}T00:00:00`) > new Date()) e.dob = 'Date of birth can’t be in the future.';
  if (v.email && !EMAIL.test(v.email.trim())) e.email = 'Enter an email like name@example.com.';
  if (v.phone && v.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number.';
  return e;
}

export function PatientInfoPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  // Values already in the URL win (the patient came back from Review); otherwise use the signed-in account.
  const [values, setValues] = useState<Record<Field, string>>({
    firstName: searchParams.get('firstName') ?? user?.firstName ?? '',
    lastName: searchParams.get('lastName') ?? user?.lastName ?? '',
    dob: searchParams.get('dob') ?? '',
    phone: searchParams.get('phone') ?? '',
    email: searchParams.get('email') ?? user?.email ?? '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const reason = searchParams.get('reason');

  const set = (f: Field) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [f]: e.target.value }));
    if (errors[f]) setErrors((x) => ({ ...x, [f]: undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    const first = (Object.keys(found) as Field[])[0];
    if (first) {
      document.getElementById(`patient-${first}`)?.focus();
      return;
    }
    const p = new URLSearchParams(searchParams);
    (Object.keys(values) as Field[]).forEach((k) => p.set(k, values[k].trim()));
    navigate(`/book/review?${p}`);
  };

  return (
    <PortalPage lead={<StepIndicator step={3} />} title="Your details" subtitle="Who is this visit for?">
      <form onSubmit={submit} noValidate>
        <Card padding="lg">
          <CardContent>
            <div className="portal-form cc-stack">
              {reason && (
                <p>
                  <strong>Reason for visit:</strong> {reason}
                </p>
              )}
              <div className="cc-grid-auto cc-grid-auto--2">
                <Input
                  id="patient-firstName"
                  label="First name"
                  autoComplete="given-name"
                  required
                  value={values.firstName}
                  onChange={set('firstName')}
                  error={errors.firstName}
                  fullWidth
                />
                <Input
                  id="patient-lastName"
                  label="Last name"
                  autoComplete="family-name"
                  required
                  value={values.lastName}
                  onChange={set('lastName')}
                  error={errors.lastName}
                  fullWidth
                />
              </div>
              <DatePicker
                id="patient-dob"
                label="Date of birth"
                autoComplete="bday"
                required
                max={new Date().toLocaleDateString('en-CA')}
                value={values.dob}
                onChange={set('dob')}
                error={errors.dob}
                fullWidth
              />
              <Input
                id="patient-phone"
                label="Phone (optional)"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                value={values.phone}
                onChange={set('phone')}
                error={errors.phone}
                fullWidth
              />
              <Input
                id="patient-email"
                label="Email (optional)"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={set('email')}
                error={errors.email}
                fullWidth
              />
            </div>
          </CardContent>
        </Card>
        <div className="portal-actions">
          <Button type="button" variant="ghost" onClick={() => navigate(`/book/time?${searchParams}`)}>
            Back
          </Button>
          <Button type="submit" variant="primary">
            Continue
          </Button>
        </div>
      </form>
    </PortalPage>
  );
}
