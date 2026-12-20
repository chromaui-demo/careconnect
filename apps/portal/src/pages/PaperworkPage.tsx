import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type PaperworkStep } from '@careconnect/api-client';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Checkbox,
  Input,
  PageLoading,
  Progress,
  Select,
  Textarea,
} from '@careconnect/design-system';
import { PortalPage } from '../components/PortalPage';
import { LoadError } from '../components/LoadError';
import { errorMessage } from '../lib/errors';

export function PaperworkPage() {
  const { id: appointmentId, questionnaireId } = useParams<{ id: string; questionnaireId?: string }>();
  const navigate = useNavigate();
  const [progress, setProgress] = useState<Awaited<ReturnType<typeof api.getPaperwork>> | null>(null);
  const [step, setStep] = useState<PaperworkStep | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!appointmentId) return;
    setLoadError(null);
    api
      .getPaperwork(appointmentId)
      .catch((e) => {
        setLoadError(errorMessage(e));
        return null;
      })
      .then((p) => {
        if (!p) return;
        setProgress(p);
        const active = questionnaireId
          ? p.steps.find((s) => s.id === questionnaireId || s.slug === questionnaireId)
          : (p.steps.find((s) => !s.completed) ?? p.steps[0]);
        if (active) {
          setStep(active);
          setAnswers(active.answers ?? {});
        }
      });
  }, [appointmentId, questionnaireId, reload]);

  const setField = (id: string, value: unknown) => setAnswers((a) => ({ ...a, [id]: value }));

  const submit = async () => {
    if (!appointmentId || !step || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await api.submitPaperwork(appointmentId, step.id, answers);
      setProgress(updated);
      const next = updated.steps.find((s) => !s.completed);
      if (next) {
        setStep(next);
        setAnswers(next.answers ?? {});
        navigate(`/visits/${appointmentId}/paperwork/${next.slug}`, { replace: true });
      } else {
        navigate(`/visits/${appointmentId}`);
      }
    } catch (e) {
      setSaveError(errorMessage(e, 'We couldn’t save this form. Your answers are still here; try again.'));
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <LoadError what="your paperwork" message={loadError} onRetry={() => setReload((n) => n + 1)} />;
  if (!step || !progress) return <PageLoading label="Loading your paperwork…" />;

  const page = step.schema.pages[0];

  return (
    <PortalPage
      breadcrumbs={[
        { label: 'My visits', href: '/visits' },
        { label: 'Visit', href: `/visits/${appointmentId}` },
        { label: 'Paperwork' },
      ]}
      title={step.title}
    >
      <Progress
        value={progress.percent}
        label={`Intake paperwork · ${progress.completed} of ${progress.total} forms complete`}
      />
      <Card padding="lg">
        <CardContent>
          <div className="portal-form">
            {page.fields.map((field) => {
              if (field.type === 'textarea') {
                return (
                  <Textarea
                    key={field.id}
                    label={field.label}
                    rows={3}
                    value={String(answers[field.id] ?? '')}
                    onChange={(e) => setField(field.id, e.target.value)}
                    fullWidth
                  />
                );
              }
              if (field.type === 'checkbox') {
                return (
                  <Checkbox
                    key={field.id}
                    label={field.label}
                    checked={!!answers[field.id]}
                    onChange={(e) => setField(field.id, e.target.checked)}
                  />
                );
              }
              if (field.type === 'select') {
                return (
                  <Select
                    key={field.id}
                    label={field.label}
                    value={String(answers[field.id] ?? '')}
                    onChange={(e) => setField(field.id, e.target.value)}
                    options={(field.options ?? []).map((o) => ({ value: o, label: o }))}
                    fullWidth
                  />
                );
              }
              return (
                <Input
                  key={field.id}
                  label={field.label}
                  type={
                    field.type === 'tel'
                      ? 'tel'
                      : field.type === 'email'
                        ? 'email'
                        : field.type === 'date'
                          ? 'date'
                          : 'text'
                  }
                  placeholder={field.placeholder}
                  value={String(answers[field.id] ?? '')}
                  onChange={(e) => setField(field.id, e.target.value)}
                  fullWidth
                />
              );
            })}
          </div>
        </CardContent>
      </Card>

      {saveError && (
        <Alert variant="error" title="This form wasn’t saved" onDismiss={() => setSaveError(null)}>
          {saveError}
        </Alert>
      )}
      <div className="portal-actions">
        <Button variant="ghost" onClick={() => navigate(`/visits/${appointmentId}`)}>
          Back to visit
        </Button>
        <Button variant="primary" loading={saving} onClick={submit}>
          {progress.steps.filter((s) => !s.completed).length <= 1 ? 'Submit and finish' : 'Save and continue'}
        </Button>
      </div>
    </PortalPage>
  );
}
