import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, createWebRTCCall } from '@careconnect/api-client';
import { Alert, Button } from '@careconnect/design-system';
import { PortalPage } from '../components/PortalPage';

export function TelemedVideoPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let call: ReturnType<typeof createWebRTCCall> | null = null;
    (async () => {
      try {
        await api.joinTelemed(id, 'patient');
        call = createWebRTCCall(id, 'patient');
        await call.start((remote) => {
          if (remoteRef.current) remoteRef.current.srcObject = remote;
          setConnected(true);
        });
        const local = call.getLocalStream();
        if (local && localRef.current) localRef.current.srcObject = local;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Allow camera and microphone access, then reload this page.');
      }
    })();
    return () => {
      call?.stop();
    };
  }, [id]);

  return (
    <PortalPage
      breadcrumbs={[
        { label: 'My visits', href: '/visits' },
        { label: 'Visit', href: `/visits/${id}` },
        { label: 'Video' },
      ]}
      title="Video visit"
    >
      {error && (
        <Alert variant="error" title="Video couldn’t start">
          {error}
        </Alert>
      )}
      <div className="portal-video">
        <figure className="portal-video__tile">
          <video ref={localRef} autoPlay muted playsInline />
          <figcaption>You</figcaption>
        </figure>
        <figure className="portal-video__tile">
          <video ref={remoteRef} autoPlay playsInline />
          <figcaption>Provider</figcaption>
        </figure>
      </div>
      <p className="portal-muted" role="status">
        {connected ? 'Connected to your provider.' : 'Waiting for your provider to join…'}
      </p>
      <div className="portal-actions portal-actions--start">
        <Button variant="danger" onClick={() => navigate(`/visits/${id}`)}>
          End call
        </Button>
      </div>
    </PortalPage>
  );
}
