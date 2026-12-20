import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  api,
  type Appointment,
  type Encounter,
  type ErxOrder,
  type ExtendedChart,
  type LabOrder,
  type PaperworkProgress,
} from '@careconnect/api-client';
import { missingSignRequirements } from '@careconnect/types';
import {
  Alert,
  Badge,
  Button,
  Card,
  PageLoading,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { PatientBanner } from '../components/PatientBanner';
import {
  AllergiesSection,
  AutosaveField,
  EXTENDED_SECTIONS,
  EncounterReview,
  LabOrdersSection,
  PrescriptionsSection,
  SaveTrackerProvider,
  ScribeSection,
  SectionRail,
  VitalsSection,
  ageInYears,
  formatDateOnly,
  formatDateTime,
  hasVitals,
  isSectionId,
  patientMrn,
  sectionDef,
  sexLabel,
  useUnsavedFields,
  type SectionId,
  type SectionMark,
} from '../components/encounter';
import { LockIcon } from '../components/encounter/icons';
import '../components/encounter/encounter.css';
import { usePageTitle } from '../shell/usePageTitle';

type LoadState = 'loading' | 'ready' | 'error';

const blank = (v?: string | null) => !v || !v.trim();

export function EncounterPage() {
  return (
    <SaveTrackerProvider>
      <EncounterWorkspace />
    </SaveTrackerProvider>
  );
}

function EncounterWorkspace() {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();
  const { push } = useToast();
  const [params, setParams] = useSearchParams();

  const [appt, setAppt] = useState<Appointment | null>(null);
  const [apptError, setApptError] = useState<string | null>(null);
  const [encounter, setEncounter] = useState<Encounter | null>(null);
  const [encounterError, setEncounterError] = useState<string | null>(null);
  const [extended, setExtended] = useState<ExtendedChart>({});
  const [extendedState, setExtendedState] = useState<LoadState>('loading');
  const [extendedError, setExtendedError] = useState<string | null>(null);
  const [paperwork, setPaperwork] = useState<PaperworkProgress | null>(null);
  const [labs, setLabs] = useState<LabOrder[]>([]);
  const [erx, setErx] = useState<ErxOrder[]>([]);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [mode, setMode] = useState<'chart' | 'review'>('chart');
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);
  const reviewHeadingRef = useRef<HTMLDivElement>(null);
  const sectionHeadingRef = useRef<HTMLHeadingElement>(null);

  const sectionParam = params.get('section');
  const section: SectionId = isSectionId(sectionParam) ? sectionParam : 'hpi';
  const selectSection = (id: SectionId, focus = false) => {
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        next.set('section', id);
        return next;
      },
      { replace: true },
    );
    setMode('chart');
    if (focus) requestAnimationFrame(() => sectionHeadingRef.current?.focus());
  };

  const loadOrders = useCallback(async (encId: string) => {
    try {
      const [l, r] = await Promise.all([api.getLabOrders(encId), api.getErxOrders(encId)]);
      setLabs(l);
      setErx(r);
      setOrdersError(null);
    } catch (e) {
      setOrdersError(e instanceof Error ? e.message : 'Orders could not be loaded.');
    }
  }, []);

  const loadExtended = useCallback(async (encId: string) => {
    setExtendedState('loading');
    setExtendedError(null);
    try {
      setExtended(await api.getExtendedChart(encId));
      setExtendedState('ready');
    } catch (e) {
      setExtendedError(e instanceof Error ? e.message : 'Request failed');
      setExtendedState('error');
    }
  }, []);

  const loadAll = useCallback(async () => {
    if (!appointmentId) return;
    setApptError(null);
    setEncounterError(null);
    api
      .getAppointment(appointmentId)
      .then(setAppt)
      .catch((e: unknown) => setApptError(e instanceof Error ? e.message : 'Request failed'));
    api
      .getPaperwork(appointmentId)
      .then(setPaperwork)
      .catch(() => setPaperwork(null));
    try {
      const enc = await api.getEncounterByAppointment(appointmentId);
      setEncounter(enc);
      if (enc.status === 'signed') setMode('review');
      void loadOrders(enc.id);
      void loadExtended(enc.id);
    } catch (e) {
      setEncounterError(e instanceof Error ? e.message : 'Request failed');
    }
  }, [appointmentId, loadExtended, loadOrders]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const reloadEncounter = useCallback(async () => {
    if (!appointmentId) return;
    setEncounter(await api.getEncounterByAppointment(appointmentId));
  }, [appointmentId]);

  const encounterId = encounter?.id;
  const saveField = useCallback(
    (key: 'chiefComplaint' | 'hpi' | 'assessment' | 'plan') => async (value: string) => {
      if (!encounterId) throw new Error('Encounter not loaded');
      const updated = await api.saveChartData(encounterId, { [key]: value });
      setEncounter((prev) => (prev ? { ...prev, [key]: updated[key] } : updated));
    },
    [encounterId],
  );
  const saveMedications = useCallback(
    async (value: string) => {
      if (!encounterId) throw new Error('Encounter not loaded');
      const medications = value
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const updated = await api.saveChartData(encounterId, { medications });
      setEncounter((prev) => (prev ? { ...prev, medications: updated.medications } : updated));
    },
    [encounterId],
  );
  const saveExtended = useCallback(
    (key: keyof ExtendedChart) => async (value: string) => {
      if (!encounterId) throw new Error('Encounter not loaded');
      const merged = await api.patchExtendedChart(encounterId, { [key]: value });
      setExtended((prev) => ({ ...prev, [key]: merged[key] }));
    },
    [encounterId],
  );

  const unsaved = useUnsavedFields();
  const missing = useMemo(
    () =>
      encounter
        ? missingSignRequirements({
            chiefComplaint: encounter.chiefComplaint,
            hpi: encounter.hpi,
            assessment: encounter.assessment,
            plan: encounter.plan,
            allergyStatus: encounter.allergyStatus,
          })
        : [],
    [encounter],
  );

  const openReview = () => {
    setSignError(null);
    setMode('review');
    requestAnimationFrame(() => reviewHeadingRef.current?.querySelector('h2')?.focus());
  };

  const sign = async () => {
    if (!encounter) return;
    setSigning(true);
    setSignError(null);
    try {
      const signed = await api.signEncounter(encounter.id);
      setEncounter(signed);
      push('Note signed.', 'success');
      window.scrollTo({ top: 0 });
      requestAnimationFrame(() => reviewHeadingRef.current?.querySelector('h2')?.focus());
    } catch (e) {
      setSignError(`${e instanceof Error ? e.message : 'Request failed'} Your note is unchanged; try again.`);
    } finally {
      setSigning(false);
    }
  };

  usePageTitle(appt?.patient && `${appt.patient.firstName} ${appt.patient.lastName} · Encounter`);

  if (apptError || encounterError) {
    const notStarted = encounterError?.toLowerCase().includes('no encounter');
    return (
      <PageContainer title="Encounter">
        <Alert
          variant={notStarted ? 'info' : 'error'}
          title={notStarted ? 'No encounter for this visit yet' : 'The encounter could not be loaded'}
          action={
            notStarted ? undefined : (
              <Button size="sm" variant="secondary" onClick={() => void loadAll()}>
                Retry
              </Button>
            )
          }
        >
          {notStarted ? 'Check the patient in to start charting.' : (apptError ?? encounterError)}
        </Alert>
        <div className="cc-enc-actions">
          <Button variant="secondary" onClick={() => navigate('/visits')}>
            Back to tracking board
          </Button>
        </div>
      </PageContainer>
    );
  }

  if (!appt?.patient || !encounter)
    return (
      <PageContainer title="Encounter">
        <PageLoading label="Loading encounter…" />
      </PageContainer>
    );

  const patient = appt.patient;
  const locked = encounter.status === 'signed';
  const extendedReady = extendedState === 'ready';
  const name = `${patient.firstName} ${patient.lastName}`;
  const age = ageInYears(patient.dateOfBirth);
  const attention = new Set(unsaved.filter((u) => u.status === 'error').map((u) => u.section));

  const marks: Partial<Record<SectionId, SectionMark>> = {
    hpi: { complete: !blank(encounter.hpi) || !blank(encounter.chiefComplaint) },
    vitals: { complete: hasVitals(encounter.vitals) },
    allergies: { complete: encounter.allergyStatus !== 'unrecorded' },
    medications: { complete: (encounter.medications?.length ?? 0) > 0 },
    assessment: { complete: !blank(encounter.assessment) && !blank(encounter.plan) },
    labs: { count: labs.length },
    erx: { count: erx.length },
    paperwork: { complete: !!paperwork?.complete },
  };
  for (const s of EXTENDED_SECTIONS) marks[s.section] = { complete: !blank(extended[s.key]) };
  for (const id of attention) marks[id as SectionId] = { ...marks[id as SectionId], attention: true };

  const def = sectionDef(section);
  const show = (id: SectionId) => mode === 'chart' && section === id;

  const extendedNotice =
    extendedState === 'error' ? (
      <Alert
        variant="error"
        title="These chart sections could not be loaded"
        action={
          <Button size="sm" variant="secondary" onClick={() => void loadExtended(encounter.id)}>
            Retry
          </Button>
        }
      >
        Editing is paused so nothing is overwritten. {extendedError}
      </Alert>
    ) : extendedState === 'loading' ? (
      <p className="cc-enc-muted" role="status">
        Loading chart sections…
      </p>
    ) : null;

  const headerActions = (
    <div className="cc-enc-header-actions">
      {appt.serviceMode === 'virtual' && !locked && (
        <Button variant="secondary" onClick={() => navigate(`/telemed/${appointmentId}/waiting`)}>
          Join telemed
        </Button>
      )}
      <Button variant="secondary" onClick={() => navigate('/visits')}>
        Back to tracking board
      </Button>
      {locked ? (
        <p className="cc-enc-signed">
          <LockIcon size={16} />
          <span>
            Signed {formatDateTime(encounter.signedAt)}
            {encounter.signedByName ? ` by ${encounter.signedByName}` : ''}
          </span>
        </p>
      ) : (
        mode === 'chart' && (
          <Button variant="primary" onClick={openReview}>
            Review and sign
          </Button>
        )
      )}
    </div>
  );

  return (
    <PageContainer>
      <div className="cc-enc">
        <PatientBanner
          className="cc-enc-banner"
          headingLevel="h1"
          name={name}
          mrn={patientMrn(patient as { id: string; mrn?: string })}
          dob={formatDateOnly(patient.dateOfBirth)}
          age={age ?? 0}
          sex={sexLabel(patient.gender) ?? ''}
          status={locked ? 'completed' : 'in-office'}
          statusLabel={locked ? 'Signed' : 'Note in progress'}
          allergies={{
            status: encounter.allergyStatus ?? 'unrecorded',
            entries: encounter.allergyEntries ?? [],
          }}
          details={
            <>
              <span>
                <span className="cc-enc-detail-label">Visit reason</span>{' '}
                {encounter.chiefComplaint || appt.reasonForVisit}
              </span>
              {paperwork && (
                <button
                  type="button"
                  className="cc-enc-chip"
                  onClick={() => selectSection('paperwork', true)}
                  aria-label={`Paperwork: ${paperwork.completed} of ${paperwork.total} forms complete. Open paperwork.`}
                >
                  Paperwork {paperwork.completed} of {paperwork.total}
                  {paperwork.complete ? ' complete' : ''}
                </button>
              )}
            </>
          }
          actions={headerActions}
        />

        {ordersError && (
          <Alert
            variant="error"
            title="Orders could not be loaded"
            action={
              <Button size="sm" variant="secondary" onClick={() => void loadOrders(encounter.id)}>
                Retry
              </Button>
            }
          >
            {ordersError}
          </Alert>
        )}

        <div className="cc-enc-layout">
          <SectionRail active={mode === 'chart' ? section : null} onSelect={(id) => selectSection(id)} marks={marks} />

          <div className="cc-enc-main">
            {mode === 'review' && (
              <Card padding="lg">
                <div ref={reviewHeadingRef} className="cc-enc-focus-target">
                  <EncounterReview
                    encounter={encounter}
                    extended={extended}
                    labs={labs}
                    erx={erx}
                    missing={missing}
                    unsaved={unsaved}
                    loadProblem={
                      extendedState === 'ready'
                        ? null
                        : {
                            message:
                              extendedState === 'loading'
                                ? 'Chart sections are still loading.'
                                : 'Some chart sections did not load, so this review is incomplete.',
                            onRetry: () => void loadExtended(encounter.id),
                          }
                    }
                    locked={locked}
                    signing={signing}
                    signError={signError}
                    onEdit={(id) => selectSection(id, true)}
                    onSign={() => void sign()}
                    onBack={() => setMode('chart')}
                  />
                </div>
              </Card>
            )}

            {/* Every section stays mounted so unsaved edits and in-flight saves survive navigation. */}
            <Card padding="lg" hidden={mode !== 'chart'} className="cc-enc-panel">
              <div className="cc-enc-panel__head">
                <h2 ref={sectionHeadingRef} tabIndex={-1} className="cc-enc-section-title">
                  {def.title}
                </h2>
                {locked && (
                  <Badge variant="completed" className="cc-enc-badge-plain">
                    Read only
                  </Badge>
                )}
              </div>

              <div hidden={!show('hpi')} className="cc-stack">
                <AutosaveField
                  id="chiefComplaint"
                  label="Chief complaint"
                  section="hpi"
                  value={encounter.chiefComplaint ?? ''}
                  onSave={saveField('chiefComplaint')}
                  readOnly={locked}
                  hint="In the patient's words, if possible."
                />
                <AutosaveField
                  id="hpi"
                  label="History of present illness"
                  section="hpi"
                  multiline
                  rows={8}
                  value={encounter.hpi ?? ''}
                  onSave={saveField('hpi')}
                  readOnly={locked}
                />
              </div>

              {EXTENDED_SECTIONS.map((s) => (
                <div key={s.key} hidden={!show(s.section)} className="cc-stack">
                  {!locked && extendedNotice}
                  <AutosaveField
                    id={`ext-${s.key}`}
                    label={s.label}
                    section={s.section}
                    multiline
                    rows={8}
                    value={extended[s.key] ?? ''}
                    onSave={saveExtended(s.key)}
                    hint={s.hint}
                    disabled={!extendedReady && !locked}
                    readOnly={locked}
                  />
                </div>
              ))}

              <div hidden={!show('vitals')}>
                <VitalsSection encounter={encounter} locked={locked} onRecorded={setEncounter} />
              </div>

              <div hidden={!show('allergies')}>
                <AllergiesSection encounter={encounter} locked={locked} onSaved={setEncounter} />
              </div>

              <div hidden={!show('medications')}>
                <AutosaveField
                  id="medications"
                  label="Current medications"
                  section="medications"
                  multiline
                  rows={6}
                  value={(encounter.medications ?? []).join('\n')}
                  onSave={saveMedications}
                  hint="One medication per line, with dose and frequency."
                  readOnly={locked}
                />
              </div>

              <div hidden={!show('assessment')} className="cc-stack">
                <AutosaveField
                  id="assessment"
                  label="Assessment"
                  section="assessment"
                  multiline
                  rows={5}
                  value={encounter.assessment ?? ''}
                  onSave={saveField('assessment')}
                  readOnly={locked}
                  hint="Diagnoses and clinical impression."
                />
                <AutosaveField
                  id="plan"
                  label="Plan"
                  section="assessment"
                  multiline
                  rows={5}
                  value={encounter.plan ?? ''}
                  onSave={saveField('plan')}
                  readOnly={locked}
                  hint="Treatment, orders, patient instructions and follow-up."
                />
              </div>

              <div hidden={!show('labs')}>
                <LabOrdersSection
                  encounterId={encounter.id}
                  orders={labs}
                  locked={locked}
                  onOrdered={() => loadOrders(encounter.id)}
                />
              </div>

              <div hidden={!show('erx')}>
                <PrescriptionsSection
                  encounter={encounter}
                  orders={erx}
                  locked={locked}
                  onSent={() => loadOrders(encounter.id)}
                />
              </div>

              <div hidden={!show('paperwork')}>
                {paperwork ? (
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeader>Form</TableHeader>
                        <TableHeader>Status</TableHeader>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {paperwork.steps.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell>{s.title}</TableCell>
                          <TableCell>
                            <Badge variant={s.completed ? 'completed' : 'warning'} className="cc-enc-badge-plain">
                              {s.completed ? 'Complete' : 'Incomplete'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="cc-enc-muted">No paperwork assigned to this visit.</p>
                )}
              </div>

              <div hidden={!show('scribe')}>
                <ScribeSection encounterId={encounter.id} locked={locked} onApplied={reloadEncounter} />
              </div>
            </Card>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
