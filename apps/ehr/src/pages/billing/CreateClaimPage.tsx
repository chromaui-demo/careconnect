import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type Appointment, type BillingPatientDetail } from '@careconnect/api-client';
import {
  Alert,
  Button,
  Checkbox,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../../shell/Page';
import { LoadState, Section, errorMessage, formatCurrency, formatDate, useLoad } from '../../components/backoffice';

export function CreateClaimPage() {
  const navigate = useNavigate();
  const { push } = useToast();
  const [patientId, setPatientId] = useState('');
  const [appointmentId, setAppointmentId] = useState('');
  const [payer, setPayer] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<BillingPatientDetail | null>(null);
  const [visits, setVisits] = useState<Appointment[]>([]);

  const patientsLoad = useLoad(useCallback(() => api.billing.getPatients(), []));
  const chargesLoad = useLoad(useCallback(() => api.billing.getChargeMasters(), []));
  const charges = useMemo(() => chargesLoad.data ?? [], [chargesLoad.data]);

  useEffect(() => {
    setDetail(null);
    setVisits([]);
    setAppointmentId('');
    setPayer('');
    if (!patientId) return;
    let current = true;
    Promise.all([api.billing.getPatient(patientId), api.getAppointments()])
      .then(([d, appts]) => {
        if (!current) return;
        setDetail(d);
        setPayer(d.coverages[0]?.payerName ?? 'Self Pay');
        setVisits(
          appts
            .filter((a) => a.patientId === patientId && (a.status === 'completed' || a.status === 'in-office'))
            .sort((a, b) => b.scheduledTime.localeCompare(a.scheduledTime)),
        );
      })
      .catch((err: unknown) => current && setError(errorMessage(err, "Couldn't load the patient's visits.")));
    return () => {
      current = false;
    };
  }, [patientId]);

  const total = charges.filter((c) => selected.has(c.id)).reduce((s, c) => s + Number(c.defaultAmount), 0);

  const submit = async () => {
    setError('');
    if (!patientId || !appointmentId || selected.size === 0) {
      setError('Choose a patient, the visit being billed and at least one charge.');
      return;
    }
    setSaving(true);
    try {
      const enc = await api.getEncounterByAppointment(appointmentId);
      const lineItems = charges
        .filter((c) => selected.has(c.id))
        .map((c) => ({ cptCode: c.cptCode, description: c.description, amount: c.defaultAmount, units: 1 }));
      const { id } = await api.createClaim({ encounterId: enc.id, patientId, payerName: payer, lineItems });
      push('Draft claim created. Add diagnoses, then submit.', 'success');
      navigate(`/billing/claims/${id}`);
    } catch (err) {
      setError(errorMessage(err, 'The claim was not created.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer
      title="Create claim"
      actions={
        <Button variant="ghost" onClick={() => navigate('/billing/claims')}>
          Cancel
        </Button>
      }
    >
      <div className="bo-page">
        {error && <Alert variant="error">{error}</Alert>}
        <Section title="Visit">
          <LoadState
            what="patients"
            loading={patientsLoad.loading}
            error={patientsLoad.error}
            onRetry={patientsLoad.reload}
          >
            <div className="bo-form">
              <Select
                label="Patient"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                fullWidth
                options={[
                  { value: '', label: 'Choose a patient' },
                  ...(patientsLoad.data ?? []).map((p) => ({
                    value: p.id,
                    label: `${p.firstName} ${p.lastName} · DOB ${formatDate(p.dateOfBirth)}`,
                  })),
                ]}
              />
              <Select
                label="Visit being billed"
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                disabled={!patientId}
                fullWidth
                options={[
                  {
                    value: '',
                    label: !patientId
                      ? 'Choose a patient first'
                      : visits.length
                        ? 'Choose a visit'
                        : 'No completed visits',
                  },
                  ...visits.map((v) => ({
                    value: v.id,
                    label: `${formatDate(v.scheduledTime)} · ${v.reasonForVisit}`,
                  })),
                ]}
              />
              <Select
                label="Payer"
                value={payer}
                onChange={(e) => setPayer(e.target.value)}
                disabled={!detail}
                fullWidth
                options={[
                  ...(detail?.coverages ?? []).map((c) => ({
                    value: c.payerName,
                    label: `${c.payerName} · member ${c.memberId ?? 'not on file'}`,
                  })),
                  { value: 'Self Pay', label: 'Self pay (bill the patient)' },
                ]}
              />
            </div>
          </LoadState>
        </Section>
        <Section
          title="Charges"
          meta={selected.size ? `${selected.size} selected · ${formatCurrency(total)}` : undefined}
        >
          <LoadState
            what="charge master"
            loading={chargesLoad.loading}
            error={chargesLoad.error}
            onRetry={chargesLoad.reload}
            hasData={!!chargesLoad.data}
            empty={charges.length === 0}
            emptyTitle="The charge master is empty"
          >
            <Table label="Charges">
              <TableHead>
                <TableRow>
                  <TableHeader visuallyHidden>Select</TableHeader>
                  <TableHeader>CPT</TableHeader>
                  <TableHeader>Description</TableHeader>
                  <TableHeader className="bo-num">Charge</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {charges.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Checkbox
                        id={`charge-${c.id}`}
                        label={`Bill ${c.cptCode}`}
                        checked={selected.has(c.id)}
                        onChange={(e) => {
                          const next = new Set(selected);
                          if (e.target.checked) next.add(c.id);
                          else next.delete(c.id);
                          setSelected(next);
                        }}
                      />
                    </TableCell>
                    <TableCell className="bo-mono">{c.cptCode}</TableCell>
                    <TableCell>{c.description}</TableCell>
                    <TableCell className="bo-num">{formatCurrency(c.defaultAmount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LoadState>
        </Section>
        <div>
          <Button
            variant="primary"
            onClick={submit}
            loading={saving}
            disabled={!patientId || !appointmentId || selected.size === 0}
          >
            Create draft claim
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
