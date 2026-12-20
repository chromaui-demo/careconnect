import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '@careconnect/api-client';
import { BookingReview } from '../components/BookingReview';
import { PortalPage } from '../components/PortalPage';
import { StepIndicator } from '../components/StepIndicator';
import { errorMessage } from '../lib/errors';
import type { LinkRenderer } from '../lib/links';

const routerLink: LinkRenderer = ({ href, className, children }) => (
  <Link to={href} className={className}>
    {children}
  </Link>
);

export function ReviewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isVirtual = searchParams.get('mode') === 'virtual';
  const get = (k: string) => searchParams.get(k)?.trim() || '';

  const reason = get('reason');
  const slotTime = get('slotTime');
  const slot = slotTime ? new Date(slotTime) : null;
  const slotValid = !!slot && !Number.isNaN(slot.getTime()) && slot.getTime() > Date.now();
  const firstName = get('firstName');
  const lastName = get('lastName');
  const dob = get('dob');

  // Every value the booking needs, with the step that collects it. Nothing is invented on the patient's behalf.
  const missing = [
    !reason && { label: 'a reason for the visit', to: `/book?${searchParams}` },
    !slotValid && {
      label: slot ? 'a time that hasn’t already passed' : 'a time',
      to: `/book/time?${searchParams}`,
    },
    (!firstName || !lastName || !dob) && {
      label: 'the patient’s name and date of birth',
      to: `/book/info?${searchParams}`,
    },
  ].filter(Boolean) as { label: string; to: string }[];

  const confirm = async () => {
    if (missing.length || loading) return;
    setLoading(true);
    setError(null);
    try {
      const appt = await api.bookAppointment({
        firstName,
        lastName,
        dateOfBirth: dob,
        phone: get('phone'),
        email: get('email'),
        reasonForVisit: reason,
        serviceMode: isVirtual ? 'virtual' : 'in-person',
        scheduledTime: slotTime,
        locationId: get('locationId') || undefined,
        providerId: get('providerId') || undefined,
      });
      navigate(`/book/confirmed?appointmentId=${appt.id}`);
    } catch (e) {
      setError(
        errorMessage(
          e,
          'We couldn’t confirm your booking. Your choices are saved here. Check your visits before trying again, or pick another time.',
        ),
      );
      setLoading(false);
    }
  };

  return (
    <PortalPage lead={<StepIndicator step={4} />} title="Review your visit" subtitle="Check the details, then confirm.">
      <BookingReview
        serviceMode={isVirtual ? 'virtual' : 'in-person'}
        place={isVirtual ? 'Video visit' : get('location') || 'Main Clinic'}
        reason={reason}
        slotTime={slotValid ? slotTime : null}
        patientName={`${firstName} ${lastName}`.trim()}
        changeLinks={{
          visit: `/book?${searchParams}`,
          time: `/book/time?${searchParams}`,
          patient: `/book/info?${searchParams}`,
        }}
        missing={missing}
        error={error}
        loading={loading}
        onConfirm={confirm}
        onBack={() => navigate(`/book/info?${searchParams}`)}
        onDismissError={() => setError(null)}
        renderLink={routerLink}
      />
    </PortalPage>
  );
}
