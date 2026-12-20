import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@careconnect/api-client';
import { Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@careconnect/design-system';
import { PageContainer } from '../../shell/Page';
import { LoadState, Section, formatCurrency, formatDate, useLoad } from '../../components/backoffice';

export function BillingPatientsPage() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const load = useLoad(useCallback(() => api.billing.getPatients(debounced || undefined), [debounced]));
  const patients = load.data ?? [];

  return (
    <PageContainer title="Billing patients">
      <div className="bo-page">
        <Section
          id="billing-patients"
          title="Patients"
          meta={load.data ? `${patients.length} ${patients.length === 1 ? 'patient' : 'patients'}` : undefined}
        >
          <div className="bo-toolbar" role="search" aria-label="Find a patient">
            <div className="bo-toolbar__grow">
              <Input
                label="Search"
                type="search"
                placeholder="Name or MRN"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                fullWidth
              />
            </div>
          </div>
          <LoadState
            what="patients"
            loading={load.loading}
            error={load.error}
            onRetry={load.reload}
            hasData={!!load.data}
            empty={patients.length === 0}
            emptyTitle={debounced ? 'No patients match' : 'No patients yet'}
            emptyDescription={debounced ? `No name or MRN matches "${debounced}".` : undefined}
          >
            <Table label="Billing patients">
              <TableHead>
                <TableRow>
                  <TableHeader>Patient</TableHeader>
                  <TableHeader>MRN</TableHeader>
                  <TableHeader>Date of birth</TableHeader>
                  <TableHeader className="bo-num">Balance</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {patients.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link className="bo-link" to={`/billing/patients/${p.id}`}>
                        {p.firstName} {p.lastName}
                      </Link>
                    </TableCell>
                    <TableCell className="bo-nowrap bo-mono">{p.mrn ?? '—'}</TableCell>
                    <TableCell className="bo-nowrap">{formatDate(p.dateOfBirth)}</TableCell>
                    <TableCell className="bo-num">
                      {p.balance > 0 ? (
                        formatCurrency(p.balance)
                      ) : (
                        <span className="bo-muted">{formatCurrency(0)}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LoadState>
        </Section>
      </div>
    </PageContainer>
  );
}
