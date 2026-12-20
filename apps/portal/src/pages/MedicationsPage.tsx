import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type PortalMedication, type RefillRequest } from '@careconnect/api-client';
import { PageContainer, useToast } from '@careconnect/design-system';
import { LoadError } from '../components/LoadError';
import { MedicationsOverview } from '../components/MedicationsOverview';
import { errorMessage } from '../lib/errors';

export function MedicationsPage() {
  const navigate = useNavigate();
  const { push: toast } = useToast();
  const [meds, setMeds] = useState<PortalMedication[]>([]);
  const [refills, setRefills] = useState<RefillRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setLoading(true);
    Promise.all([api.portal.getMedications(), api.portal.getRefillRequests()])
      .then(([m, r]) => {
        setMeds(m);
        setRefills(r);
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  // Sends the request for the current supply to the same pharmacy, then shows where it stands.
  const requestRefill = async (m: PortalMedication) => {
    try {
      await api.portal.requestRefill({
        medication: m.medication,
        dosage: m.dosage,
        pharmacy: m.pharmacy,
        ...(m.source === 'erx' ? { erxOrderId: m.id } : {}),
      });
      setRefills(await api.portal.getRefillRequests());
      toast(`Refill requested for ${m.medication}`, 'success');
    } catch (e) {
      toast(errorMessage(e, 'Your refill request wasn’t sent. Try again.'), 'error');
      throw e;
    }
  };

  return (
    // The overview carries the page's headline, so there is no separate page header here.
    <PageContainer as="div">
      {error ? (
        <div className="cc-stack cc-stack--lg">
          <h1 className="portal-sr-only">Medications</h1>
          <LoadError what="your medications" message={error} onRetry={load} />
        </div>
      ) : (
        <MedicationsOverview
          medications={meds}
          refills={refills}
          loading={loading}
          onRequestRefill={requestRefill}
          onRefillForm={(m) => navigate(`/medications/refill?medication=${encodeURIComponent(m.medication)}`)}
        />
      )}
    </PageContainer>
  );
}
