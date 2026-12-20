import type { PortalBillingSummary } from '@careconnect/api-client';
import { Badge, Card, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@careconnect/design-system';
import '../../styles/shared.css';
import './Billing.css';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatMoney = (n: number) => money.format(n);

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/[-_]/g, ' ');

export interface BillingSummaryProps {
  balance: number;
  openClaims: number;
  /** Shows the pay action while the payment form is closed. */
  onPay?: () => void;
}

/** The balance on a sky tint, set large, with the open-claims count and the pay action. */
export function BillingSummary({ balance, openClaims, onPay }: BillingSummaryProps) {
  const due = balance > 0;
  return (
    <section className="portal-bill-summary" aria-labelledby="bill-summary-title">
      <div className="portal-bill-summary__main">
        <h2 id="bill-summary-title" className="portal-bill-summary__label">
          {due ? 'Balance due' : 'Balance'}
        </h2>
        <p className="portal-bill-summary__amount">{formatMoney(balance)}</p>
        <p className="portal-bill-summary__note">
          {openClaims === 0 ? 'No open claims' : `${openClaims} open ${openClaims === 1 ? 'claim' : 'claims'}`}
          {!due && ' · Nothing to pay right now'}
        </p>
      </div>
      {due && onPay && (
        <button type="button" className="portal-bill-summary__pay" onClick={onPay}>
          Pay balance
        </button>
      )}
    </section>
  );
}

export interface BillingTablesProps {
  billing: PortalBillingSummary;
  /** IANA time zone for dates. Defaults to the browser's zone. */
  timeZone?: string;
}

/** Claims, then payment history, each in a rounded panel with money aligned right. */
export function ClaimsTable({ billing, timeZone }: BillingTablesProps) {
  const date = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'medium' });
  return (
    <Card padding="none" className="portal-table-panel">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeader>Date</TableHeader>
            <TableHeader>Payer</TableHeader>
            <TableHeader className="portal-num">Amount</TableHeader>
            <TableHeader>Status</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {billing.claims.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{date.format(new Date(c.submittedAt ?? c.createdAt))}</TableCell>
              <TableCell>{c.payerName ?? '—'}</TableCell>
              <TableCell className="portal-num">{formatMoney(c.totalAmount)}</TableCell>
              <TableCell>
                <Badge variant={c.status === 'paid' ? 'success' : c.status === 'denied' ? 'error' : 'default'}>
                  {sentence(c.status)}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

export function PaymentsTable({ billing, timeZone }: BillingTablesProps) {
  const date = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'medium' });
  return (
    <Card padding="none" className="portal-table-panel">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeader>Date</TableHeader>
            <TableHeader className="portal-num">Amount</TableHeader>
            <TableHeader>Method</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {billing.recentPayments.map((p) => (
            <TableRow key={p.id}>
              <TableCell>{p.createdAt ? date.format(new Date(p.createdAt)) : '—'}</TableCell>
              <TableCell className="portal-num">{formatMoney(p.amount)}</TableCell>
              <TableCell>{p.method ? sentence(p.method) : '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
