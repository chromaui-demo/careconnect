import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, type Appointment } from '@careconnect/api-client';
import { Button, Skeleton } from '@careconnect/design-system';
import { BookingTicket } from '../components/BookingTicket';
import { visitPlace } from '../lib/visit';

export function ConfirmationPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const appointmentId = params.get('appointmentId');
  const [appt, setAppt] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(!!appointmentId);

  useEffect(() => {
    if (!appointmentId) return;
    // The booking already succeeded; if the details fail to load the page still confirms it.
    api
      .getAppointment(appointmentId)
      .then(setAppt)
      .catch(() => setAppt(null))
      .finally(() => setLoading(false));
  }, [appointmentId]);

  return (
    <div className="portal-confirmation">
      <header className="portal-confirmation__head">
        <h1 className="portal-confirmation__title">Your visit is booked</h1>
        <p className="portal-confirmation__lede">
          Complete your intake paperwork before your visit so check-in is quick.
        </p>
      </header>

      {loading && <Skeleton height={280} className="portal-confirmation__skeleton" />}
      {appt && (
        <BookingTicket
          scheduledTime={appt.scheduledTime}
          provider={appt.provider}
          place={visitPlace(appt)}
          reason={appt.reasonForVisit}
          serviceMode={appt.serviceMode === 'virtual' ? 'virtual' : 'in-person'}
          reference={appt.id.slice(0, 8).toUpperCase()}
        />
      )}

      <div className="portal-actions portal-actions--center">
        <Button variant="secondary" onClick={() => navigate('/')}>
          Back to home
        </Button>
        <Button variant="secondary" onClick={() => navigate(appointmentId ? `/visits/${appointmentId}` : '/visits')}>
          View visit
        </Button>
        {appointmentId && (
          <Button variant="primary" onClick={() => navigate(`/visits/${appointmentId}/paperwork`)}>
            Complete paperwork
          </Button>
        )}
      </div>
    </div>
  );
}
