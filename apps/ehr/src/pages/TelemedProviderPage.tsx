import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Appointment, createWebRTCCall } from '@careconnect/api-client';
import { Alert, Button, Modal, useToast } from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import { usePageTitle } from '../shell/usePageTitle';
import { LoadState, Section, errorMessage, formatDate, formatDateTime, useLoad } from '../components/backoffice';

const SESSION_STATUS: Record<string, string> = {
  waiting: 'Waiting for the patient to join',
  'patient-ready': 'Patient is in the waiting room',
  'in-call': 'Visit in progress',
  ended: 'Visit ended',
};

function patientName(appt: Appointment | null | undefined) {
  return appt?.patient ? `${appt.patient.firstName} ${appt.patient.lastName}` : 'Patient';
}

/** Who the visit is with, so the provider never joins the wrong call. */
function VisitHeader({ appt }: { appt: Appointment }) {
  return (
    <dl className="bo-facts">
      <div>
        <dt>Patient</dt>
        <dd>
          <Link className="bo-link" to={`/patients/${appt.patientId}`}>
            {patientName(appt)}
          </Link>
        </dd>
      </div>
      {appt.patient?.dateOfBirth && (
        <div>
          <dt>Date of birth</dt>
          <dd>{formatDate(appt.patient.dateOfBirth)}</dd>
        </div>
      )}
      <div>
        <dt>Scheduled</dt>
        <dd>{formatDateTime(appt.scheduledTime)}</dd>
      </div>
      <div>
        <dt>Reason for visit</dt>
        <dd>{appt.reasonForVisit || '—'}</dd>
      </div>
      <div>
        <dt>Provider</dt>
        <dd>{appt.provider || '—'}</dd>
      </div>
    </dl>
  );
}

export function TelemedWaitingPage() {
  const { appointmentId = '' } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();
  const apptLoad = useLoad(useCallback(() => api.getAppointment(appointmentId), [appointmentId]));
  const sessionLoad = useLoad(useCallback(() => api.getTelemedSession(appointmentId), [appointmentId]));
  const status = sessionLoad.data?.status;

  return (
    <PageContainer title="Virtual visit waiting room">
      <div className="bo-page">
        <Section id="visit" title="Visit">
          <LoadState what="the appointment" loading={apptLoad.loading} error={apptLoad.error} onRetry={apptLoad.reload}>
            {apptLoad.data && <VisitHeader appt={apptLoad.data} />}
          </LoadState>
        </Section>
        <Section id="status" title="Status">
          <LoadState
            what="the visit status"
            loading={sessionLoad.loading}
            error={sessionLoad.error}
            onRetry={sessionLoad.reload}
          >
            <p className="bo-note" role="status">
              {status ? (SESSION_STATUS[status] ?? status) : '—'}
            </p>
            <div className="bo-row-actions">
              <Button
                variant="primary"
                disabled={status === 'ended'}
                onClick={() => navigate(`/telemed/${appointmentId}/video`)}
              >
                Start video visit
              </Button>
              <Button variant="secondary" onClick={sessionLoad.reload} loading={sessionLoad.loading}>
                Refresh status
              </Button>
            </div>
          </LoadState>
        </Section>
      </div>
    </PageContainer>
  );
}

export function TelemedProviderPage() {
  const { appointmentId = '' } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();
  const { push } = useToast();
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);
  const callRef = useRef<ReturnType<typeof createWebRTCCall> | null>(null);
  const apptLoad = useLoad(useCallback(() => api.getAppointment(appointmentId), [appointmentId]));
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [ending, setEnding] = useState(false);
  const [endError, setEndError] = useState<string | null>(null);

  useEffect(() => {
    if (!appointmentId) return;
    let cancelled = false;
    (async () => {
      try {
        await api.joinTelemed(appointmentId, 'provider');
        const call = createWebRTCCall(appointmentId, 'provider');
        callRef.current = call;
        await call.start((remote) => {
          if (remoteRef.current) remoteRef.current.srcObject = remote;
          if (!cancelled) setRemoteConnected(true);
        });
        const local = call.getLocalStream();
        if (local && localRef.current) localRef.current.srcObject = local;
      } catch (err) {
        if (!cancelled) setMediaError(errorMessage(err));
      }
    })();
    return () => {
      cancelled = true;
      callRef.current?.stop();
      callRef.current = null;
    };
  }, [appointmentId]);

  const toggleTrack = (kind: 'audio' | 'video') => {
    const stream = callRef.current?.getLocalStream();
    const tracks = kind === 'audio' ? stream?.getAudioTracks() : stream?.getVideoTracks();
    const next = kind === 'audio' ? !micOn : !cameraOn;
    tracks?.forEach((t) => {
      t.enabled = next;
    });
    if (kind === 'audio') setMicOn(next);
    else setCameraOn(next);
  };

  const endVisit = async () => {
    setEnding(true);
    setEndError(null);
    try {
      await api.endTelemed(appointmentId);
      callRef.current?.stop();
      callRef.current = null;
      push('Video visit ended. Finish documenting the encounter.', 'success');
      navigate(`/encounter/${appointmentId}`);
    } catch (err) {
      setEndError(errorMessage(err));
      setEnding(false);
    }
  };

  const name = patientName(apptLoad.data);
  usePageTitle(apptLoad.data && `Video visit · ${name}`);

  return (
    <PageContainer
      title={apptLoad.data ? `Video visit with ${name}` : 'Video visit'}
      actions={
        <Button variant="secondary" onClick={() => navigate(`/encounter/${appointmentId}`)}>
          Open encounter
        </Button>
      }
    >
      <div className="bo-page">
        <LoadState what="the appointment" loading={apptLoad.loading} error={apptLoad.error} onRetry={apptLoad.reload}>
          {apptLoad.data && <VisitHeader appt={apptLoad.data} />}
        </LoadState>

        {mediaError && (
          <Alert variant="warning" title="Camera or microphone isn't available">
            {mediaError}. Check the browser's camera and microphone permissions, then reload this page.
          </Alert>
        )}

        <div className="bo-call">
          <figure className="bo-tile">
            <video ref={remoteRef} autoPlay playsInline />
            {!remoteConnected && <div className="bo-tile__off">Waiting for {name} to connect…</div>}
            <figcaption>{name}</figcaption>
          </figure>
          <figure className="bo-tile">
            <video ref={localRef} autoPlay muted playsInline />
            {!cameraOn && <div className="bo-tile__off">Your camera is off</div>}
            <figcaption>You</figcaption>
          </figure>
        </div>

        <div className="bo-controls" role="toolbar" aria-label="Call controls">
          <Button variant="secondary" aria-pressed={!micOn} onClick={() => toggleTrack('audio')}>
            {micOn ? 'Mute' : 'Unmute'}
          </Button>
          <Button variant="secondary" aria-pressed={!cameraOn} onClick={() => toggleTrack('video')}>
            {cameraOn ? 'Turn camera off' : 'Turn camera on'}
          </Button>
          <Button variant="danger" onClick={() => setConfirmEnd(true)}>
            End visit
          </Button>
        </div>
      </div>

      <Modal
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        title="End the video visit?"
        description={`The call with ${name} ends for both of you. You'll go to the encounter to finish documenting.`}
        onConfirm={endVisit}
        confirmLabel="End visit"
        confirmVariant="danger"
        confirmLoading={ending}
      >
        {endError && (
          <Alert variant="error" title="Couldn't end the visit">
            {endError}
          </Alert>
        )}
      </Modal>
    </PageContainer>
  );
}
