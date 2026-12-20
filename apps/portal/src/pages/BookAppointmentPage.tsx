import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, CardContent, Select } from '@careconnect/design-system';
import { PortalPage } from '../components/PortalPage';
import { StepIndicator } from '../components/StepIndicator';

const REASONS = [
  { value: '', label: 'Select a reason...' },
  { value: 'Cough and/or congestion', label: 'Cough and/or congestion' },
  { value: 'Fever', label: 'Fever' },
  { value: 'Throat pain', label: 'Throat pain' },
  { value: 'Ear pain', label: 'Ear pain' },
  { value: 'Abdominal pain', label: 'Abdominal pain' },
  { value: 'Back pain', label: 'Back pain' },
  { value: 'Skin rash', label: 'Skin rash' },
  { value: 'Annual physical', label: 'Annual physical' },
  { value: 'Other', label: 'Other' },
];

export function BookAppointmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isVirtual = searchParams.get('mode') === 'virtual';
  const [reason, setReason] = useState(searchParams.get('reason') ?? '');
  const [location, setLocation] = useState(searchParams.get('location') ?? 'Main Clinic');

  return (
    <PortalPage
      lead={<StepIndicator step={1} />}
      title={isVirtual ? 'Book a virtual visit' : 'Book an in-person visit'}
      subtitle="Tell us about your visit so we can match you with the right provider."
    >
      <Card padding="lg">
        <CardContent>
          <div className="portal-form">
            <Select
              label="Reason for visit"
              options={REASONS}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              fullWidth
            />

            {!isVirtual && (
              <Select
                label="Preferred location"
                options={[
                  { value: 'Main Clinic', label: 'Main Clinic' },
                  { value: 'Urgent Care West', label: 'Urgent Care West' },
                ]}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                fullWidth
              />
            )}
          </div>
        </CardContent>
      </Card>

      <div className="portal-actions">
        <Button
          variant="ghost"
          onClick={() => navigate(isVirtual ? '/book/service/virtual' : '/book/service/in-person')}
        >
          Back
        </Button>
        <Button
          variant="primary"
          disabled={!reason}
          onClick={() =>
            navigate(
              `/book/time?mode=${isVirtual ? 'virtual' : 'in-person'}&reason=${encodeURIComponent(reason)}&location=${encodeURIComponent(location)}`,
            )
          }
        >
          Continue
        </Button>
      </div>
    </PortalPage>
  );
}
