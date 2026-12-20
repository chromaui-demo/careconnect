import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { api, type PatientDocument } from '@careconnect/api-client';
import {
  Alert,
  Button,
  EmptyState,
  FileUpload,
  Input,
  PageLoading,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@careconnect/design-system';
import { PatientChartLayout } from '../components/frontdesk/PatientChartLayout';
import { LoadError, errorText } from '../components/frontdesk/LoadError';
import { formatDayTime } from '../components/frontdesk/format';

const CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'insurance', label: 'Insurance card' },
  { value: 'identification', label: 'Photo ID' },
  { value: 'consent', label: 'Consent form' },
  { value: 'outside-records', label: 'Outside records' },
];
const categoryLabel = (value: string) =>
  CATEGORIES.find((c) => c.value === value)?.label ?? value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, ' ');

function Documents({ patientId }: { patientId: string }) {
  const { push } = useToast();
  const formId = useId();
  const [docs, setDocs] = useState<PatientDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('general');
  const [fileName, setFileName] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDocs(await api.getPatientDocuments(patientId));
    } catch (e) {
      setError(errorText(e, 'Documents could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!title.trim() || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      await api.uploadPatientDocument(patientId, {
        title: title.trim(),
        category,
        fileName: fileName || `${title.trim().replace(/\s+/g, '-').toLowerCase()}.pdf`,
      });
      push(`“${title.trim()}” added to the chart.`, 'success');
      setTitle('');
      setFileName('');
      setTouched(false);
      void load();
    } catch (e) {
      setSaveError(errorText(e, 'The document was not saved. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cc-stack cc-stack--lg">
      <section className="cc-visit__details" aria-labelledby="add-document">
        <h2 id="add-document" className="cc-frontdesk__section-title">
          Add a document
        </h2>
        <form id={formId} className="cc-frontdesk__form" onSubmit={submit} noValidate>
          {saveError && <Alert variant="error">{saveError}</Alert>}
          <div className="cc-frontdesk__form-row">
            <Input
              id="doc-title"
              label="Title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={touched && !title.trim() ? 'Enter a title for the document.' : undefined}
              fullWidth
            />
            <Select
              id="doc-category"
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={CATEGORIES}
              fullWidth
            />
          </div>
          <FileUpload
            label="File (optional)"
            accept=".pdf,.jpg,.png"
            hint={
              fileName
                ? `Selected: ${fileName}`
                : 'PDF or image. Without a file, only the title and category are saved.'
            }
            onFilesSelected={(files) => setFileName(files[0]?.name ?? '')}
          />
          <div className="cc-frontdesk__form-actions">
            <Button type="submit" variant="primary" loading={saving}>
              Add document
            </Button>
          </div>
        </form>
      </section>

      <section className="cc-stack cc-stack--sm" aria-labelledby="documents-on-file">
        <h2 id="documents-on-file" className="cc-frontdesk__section-title">
          On file
        </h2>
        {loading ? (
          <PageLoading label="Loading documents…" />
        ) : error ? (
          <LoadError title="Documents could not be loaded" message={error} onRetry={() => void load()} />
        ) : docs.length === 0 ? (
          <EmptyState title="No documents yet" description="Documents you add appear here, newest first." />
        ) : (
          <Table label="Documents on file">
            <TableHead>
              <TableRow>
                <TableHeader>Title</TableHeader>
                <TableHeader>Category</TableHeader>
                <TableHeader>File</TableHeader>
                <TableHeader>Added</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {docs.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.title}</TableCell>
                  <TableCell>{categoryLabel(d.category)}</TableCell>
                  <TableCell>{d.fileName ?? '—'}</TableCell>
                  <TableCell>{formatDayTime(d.uploadedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}

export function PatientDocsPage() {
  return (
    <PatientChartLayout section="docs">{({ patient }) => <Documents patientId={patient.id} />}</PatientChartLayout>
  );
}
