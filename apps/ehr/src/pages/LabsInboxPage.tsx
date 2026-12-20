import { useCallback, useState } from 'react';
import { api, type UnsolicitedLab } from '@careconnect/api-client';
import {
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@careconnect/design-system';
import { PageContainer } from '../shell/Page';
import {
  LoadState,
  ResultFlag,
  Section,
  errorMessage,
  formatDate,
  formatDateTime,
  sentenceCase,
  useLoad,
} from '../components/backoffice';
import { LabMatchDialog } from '../components/backoffice/LabMatchDialog';

function ResultCell({ l }: { l: UnsolicitedLab }) {
  return (
    <span className="bo-cell-stack">
      <span>
        <strong className="bo-tabular">
          {l.resultValue} {l.resultUnit}
        </strong>{' '}
        <ResultFlag flag={l.flag} />
      </span>
      <span>{l.referenceRange ? `Ref ${l.referenceRange}` : 'No reference range'}</span>
    </span>
  );
}

export function LabsInboxPage() {
  const { push } = useToast();
  const [matching, setMatching] = useState<UnsolicitedLab | null>(null);
  const [lastMatched, setLastMatched] = useState<UnsolicitedLab | null>(null);
  const inboxLoad = useLoad(useCallback(() => api.backoffice.getLabsInbox('inbox'), []));
  const matchedLoad = useLoad(useCallback(() => api.backoffice.getLabsInbox('matched'), []));
  const items = inboxLoad.data ?? [];
  const matched = (matchedLoad.data ?? []).slice(0, 10);
  const abnormal = items.filter((l) => l.flag === 'H' || l.flag === 'L').length;

  const undo = async (lab: UnsolicitedLab) => {
    try {
      await api.backoffice.unmatchLab(lab.id);
      push(`${lab.testName} for ${lab.reportedName ?? lab.patientName} is back in the inbox.`, 'success');
      if (lastMatched?.id === lab.id) setLastMatched(null);
      inboxLoad.reload();
      matchedLoad.reload();
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  return (
    <PageContainer title="Lab inbox">
      <div className="bo-page">
        {lastMatched && (
          <Alert
            variant="success"
            title="Result filed"
            onDismiss={() => setLastMatched(null)}
            action={
              <Button size="sm" variant="secondary" onClick={() => undo(lastMatched)}>
                Undo
              </Button>
            }
          >
            {lastMatched.testName} {lastMatched.resultValue} {lastMatched.resultUnit} filed to{' '}
            {lastMatched.matchedPatientName}
            {lastMatched.matchedPatientMrn ? ` (${lastMatched.matchedPatientMrn})` : ''}.
          </Alert>
        )}

        <Section
          id="lab-inbox"
          title="Results to match"
          meta={
            inboxLoad.data
              ? `${items.length} outside ${items.length === 1 ? 'result' : 'results'} not yet on a chart · ${abnormal} outside the reference range`
              : undefined
          }
        >
          <LoadState
            what="lab results"
            loading={inboxLoad.loading}
            error={inboxLoad.error}
            onRetry={inboxLoad.reload}
            hasData={!!inboxLoad.data}
            empty={items.length === 0}
            emptyTitle="Inbox clear"
            emptyDescription="Results from outside labs that don't match a chart automatically appear here."
          >
            <Table label="Results to match">
              <TableHead>
                <TableRow>
                  <TableHeader>Received</TableHeader>
                  <TableHeader>Reported patient</TableHeader>
                  <TableHeader>Test</TableHeader>
                  <TableHeader>Result</TableHeader>
                  <TableHeader>Ordered by</TableHeader>
                  <TableHeader visuallyHidden>Actions</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="bo-nowrap">{formatDateTime(l.receivedAt)}</TableCell>
                    <TableCell>
                      <span className="bo-cell-stack">
                        <span>{l.reportedName ?? l.patientName}</span>
                        <span>
                          DOB {formatDate(l.reportedDob)}
                          {l.reportedSex ? ` · ${sentenceCase(l.reportedSex)}` : ''}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell>{l.testName}</TableCell>
                    <TableCell>
                      <ResultCell l={l} />
                    </TableCell>
                    <TableCell>
                      <span className="bo-cell-stack">
                        <span>{l.orderingProvider ?? 'Not reported'}</span>
                        <span>{l.performingLab ?? ''}</span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="bo-row-actions">
                        <Button size="sm" variant="secondary" onClick={() => setMatching(l)}>
                          Match to chart
                          <span className="cc-visually-hidden">
                            : {l.testName} for {l.reportedName}
                          </span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LoadState>
        </Section>

        <Section
          id="lab-matched"
          title="Recently filed"
          meta="The last 10 results matched to a chart. Undo returns a result to the inbox."
        >
          <LoadState
            what="filed results"
            loading={matchedLoad.loading}
            error={matchedLoad.error}
            onRetry={matchedLoad.reload}
            hasData={!!matchedLoad.data}
            empty={matched.length === 0}
            emptyTitle="Nothing filed yet"
          >
            <Table label="Recently filed results">
              <TableHead>
                <TableRow>
                  <TableHeader>Filed</TableHeader>
                  <TableHeader>Test</TableHeader>
                  <TableHeader>Reported as</TableHeader>
                  <TableHeader>Filed to chart</TableHeader>
                  <TableHeader>By</TableHeader>
                  <TableHeader visuallyHidden>Actions</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {matched.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="bo-nowrap">{formatDateTime(l.matchedAt)}</TableCell>
                    <TableCell>
                      {l.testName} {l.resultValue} {l.resultUnit} <ResultFlag flag={l.flag} />
                    </TableCell>
                    <TableCell>
                      {l.reportedName} · DOB {formatDate(l.reportedDob)}
                    </TableCell>
                    <TableCell>
                      {l.matchedPatientName ?? l.patientName}
                      {l.matchedPatientMrn ? ` · ${l.matchedPatientMrn}` : ''}
                    </TableCell>
                    <TableCell>{l.matchedBy ?? '—'}</TableCell>
                    <TableCell>
                      <div className="bo-row-actions">
                        <Button size="sm" variant="ghost" onClick={() => undo(l)}>
                          Undo<span className="cc-visually-hidden"> match of {l.testName}</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LoadState>
        </Section>
      </div>
      {matching && (
        <LabMatchDialog
          result={matching}
          onClose={() => setMatching(null)}
          onMatched={(m) => {
            setMatching(null);
            setLastMatched(m);
            inboxLoad.reload();
            matchedLoad.reload();
          }}
        />
      )}
    </PageContainer>
  );
}
