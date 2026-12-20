import { useEffect, useState } from 'react';
import { api, type PortalBillingSummary } from '@careconnect/api-client';
import {
  Alert,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  PageLoading,
  Select,
  useToast,
} from '@careconnect/design-system';
import { BillingSummary, ClaimsTable, PaymentsTable, formatMoney } from '../components/Billing';
import { PortalPage } from '../components/PortalPage';
import { errorMessage } from '../lib/errors';

export function BillsPage() {
  const { push: toast } = useToast();
  const [billing, setBilling] = useState<PortalBillingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [claimId, setClaimId] = useState('');
  const [paying, setPaying] = useState(false);
  const [payTouched, setPayTouched] = useState(false);
  const [showPayForm, setShowPayForm] = useState(false);

  const load = () => {
    api.portal
      .getBilling()
      .then((b) => {
        setBilling(b);
        setPayAmount(b.balance > 0 ? String(b.balance) : '');
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load billing'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const amountProblem = (() => {
    const amount = Number(payAmount);
    if (!payAmount.trim() || !Number.isFinite(amount)) return 'Enter an amount.';
    if (amount < 0.01) return 'Enter at least $0.01.';
    if (!/^\d+(\.\d{1,2})?$/.test(payAmount.trim())) return 'Use dollars and cents, like 40.00.';
    const owed = billing?.balance ?? 0;
    if (owed > 0 && amount > owed) return `That’s more than your balance of ${formatMoney(owed)}.`;
    return null;
  })();

  const pay = async () => {
    setPayTouched(true);
    if (amountProblem || paying) return;
    const amount = Number(payAmount);
    setPaying(true);
    try {
      const result = await api.portal.payBill({ amount, claimId: claimId || undefined });
      toast(`Payment of ${formatMoney(amount)} recorded`, 'success');
      setBilling((prev) => (prev ? { ...prev, balance: result.balance } : prev));
      setShowPayForm(false);
      load();
    } catch (e) {
      toast(errorMessage(e, 'We couldn’t confirm your payment. Check your balance before trying again.'), 'error');
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <PageLoading label="Loading billing…" />;

  const balance = billing?.balance ?? 0;

  return (
    <PortalPage title="Billing" subtitle="Your balance, claims and payments.">
      {error && <Alert variant="error">{error}</Alert>}
      <BillingSummary
        balance={balance}
        openClaims={billing?.claims.filter((c) => c.status !== 'paid').length ?? 0}
        onPay={showPayForm ? undefined : () => setShowPayForm(true)}
      />
      {balance > 0 && (
        <Alert variant="info">
          Demo payments are simulated — no real card is charged. Payments update your account balance immediately.
        </Alert>
      )}
      {showPayForm && (
        <Card padding="lg">
          <CardContent>
            <div className="portal-form">
              <Input
                label="Amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                max={billing && billing.balance > 0 ? billing.balance : undefined}
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                error={payTouched && amountProblem ? amountProblem : undefined}
                fullWidth
              />
              {billing && billing.claims.length > 0 && (
                <Select
                  label="Apply to claim (optional)"
                  value={claimId}
                  onChange={(e) => setClaimId(e.target.value)}
                  options={[
                    { value: '', label: 'General payment' },
                    ...billing.claims.map((c) => ({
                      value: c.id,
                      label: `${c.payerName ?? 'Claim'} — ${formatMoney(c.totalAmount)}`,
                    })),
                  ]}
                  fullWidth
                />
              )}
              <div className="portal-actions">
                <Button variant="ghost" onClick={() => setShowPayForm(false)}>
                  Cancel
                </Button>
                <Button variant="primary" loading={paying} onClick={pay}>
                  Submit payment
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      <h2 className="portal-section-title">Claims</h2>
      {!billing?.claims.length ? (
        <EmptyState title="No claims" description="Insurance claims from your visits will appear here." />
      ) : (
        <ClaimsTable billing={billing} />
      )}
      {billing && billing.recentPayments.length > 0 && (
        <>
          <h2 className="portal-section-title">Payment history</h2>
          <PaymentsTable billing={billing} />
        </>
      )}
    </PortalPage>
  );
}
