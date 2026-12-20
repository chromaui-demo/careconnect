import { useState, type FormEvent } from 'react';
import { api, type PaymentReceipt, type RecordPaymentInput } from '@careconnect/api-client';
import { Alert, Button, Checkbox, Input, Modal, Select } from '@careconnect/design-system';
import { errorMessage, formatCurrency, formatDateTime } from './format';

export interface PaymentAccount {
  patientId: string;
  name: string;
  balance: number;
  mrn?: string | null;
}

const METHODS: Array<{ value: RecordPaymentInput['method']; label: string; reference: string }> = [
  { value: 'check', label: 'Check', reference: 'Check number' },
  { value: 'card', label: 'Card', reference: 'Card authorization or last 4 digits' },
  { value: 'cash', label: 'Cash', reference: 'Receipt number (optional)' },
  { value: 'ach', label: 'Bank transfer (ACH)', reference: 'Transfer reference' },
];

/** Record a patient payment: validated form, a confirmation step, then a receipt with the new balance. */
export function PaymentDialog({
  row,
  onClose,
  onRecorded,
}: {
  row: PaymentAccount;
  onClose: () => void;
  onRecorded: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<RecordPaymentInput['method']>('check');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [allowCredit, setAllowCredit] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);

  const value = Number(amount);
  const methodInfo = METHODS.find((m) => m.value === method)!;
  const overBalance = value > row.balance;
  const amountError =
    amount === ''
      ? ''
      : !Number.isFinite(value) || value <= 0
        ? 'Enter an amount greater than $0.00.'
        : !/^\d+(\.\d{1,2})?$/.test(amount.trim())
          ? 'Use dollars and cents, e.g. 45.00.'
          : overBalance && !allowCredit
            ? `More than the ${formatCurrency(row.balance)} balance. Tick "Record the excess as a credit" to accept it.`
            : '';
  const referenceRequired = method === 'check' || method === 'ach';
  const valid = amount !== '' && !amountError && (!referenceRequired || reference.trim() !== '');

  const review = (e: FormEvent) => {
    e.preventDefault();
    if (valid) setConfirming(true);
  };

  const record = async () => {
    setSaving(true);
    setError('');
    try {
      const result = await api.backoffice.recordPatientPayment(row.patientId, {
        amount: Math.round(value * 100) / 100,
        method,
        reference: reference.trim() || undefined,
        note: note.trim() || undefined,
        allowOverpayment: allowCredit,
      });
      setReceipt(result);
      onRecorded();
    } catch (err) {
      setError(errorMessage(err, 'The payment was not recorded.'));
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  };

  if (receipt) {
    return (
      <Modal open title="Payment recorded" onClose={onClose} footer={<Button onClick={onClose}>Done</Button>}>
        <dl className="bo-facts">
          <div>
            <dt>Patient</dt>
            <dd>{row.name}</dd>
          </div>
          <div>
            <dt>Amount</dt>
            <dd>{formatCurrency(receipt.amount)}</dd>
          </div>
          <div>
            <dt>Method</dt>
            <dd>
              {methodInfo.label}
              {reference ? ` · ${reference}` : ''}
            </dd>
          </div>
          <div>
            <dt>Recorded</dt>
            <dd>{formatDateTime(receipt.paidAt)}</dd>
          </div>
          <div>
            <dt>Balance before</dt>
            <dd>{formatCurrency(receipt.previousBalance)}</dd>
          </div>
          <div>
            <dt>Balance now</dt>
            <dd>{formatCurrency(receipt.balance)}</dd>
          </div>
        </dl>
      </Modal>
    );
  }

  if (confirming) {
    return (
      <Modal
        open
        title={`Record ${formatCurrency(value)} from ${row.name}?`}
        onClose={() => setConfirming(false)}
        cancelLabel="Back"
        confirmLabel="Record payment"
        onConfirm={record}
        confirmLoading={saving}
      >
        <p className="bo-flush">
          {methodInfo.label}
          {reference ? ` · ${reference}` : ''}. The balance goes from {formatCurrency(row.balance)} to{' '}
          {formatCurrency(Math.max(0, row.balance - value))}
          {overBalance ? `, with a ${formatCurrency(value - row.balance)} credit on the account` : ''}.
        </p>
      </Modal>
    );
  }

  return (
    <Modal
      open
      title={`Record payment · ${row.name}`}
      description={`Balance ${formatCurrency(row.balance)} · MRN ${row.mrn ?? '—'}`}
      onClose={onClose}
      formId="ar-payment"
      confirmLabel="Review payment"
      confirmDisabled={!valid}
      dirty={amount !== '' || reference !== ''}
    >
      <form id="ar-payment" className="bo-form bo-form--narrow" onSubmit={review} noValidate>
        {error && (
          <Alert variant="error" className="bo-form__full">
            {error}
          </Alert>
        )}
        <Input
          label="Amount (USD)"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          error={amountError || undefined}
          required
          autoFocus
        />
        <Select
          label="Payment method"
          value={method}
          onChange={(e) => setMethod(e.target.value as RecordPaymentInput['method'])}
          options={METHODS.map((m) => ({ value: m.value, label: m.label }))}
        />
        <Input
          label={methodInfo.reference}
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          required={referenceRequired}
          hint={referenceRequired ? 'Required for this method' : undefined}
        />
        <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        {overBalance && (
          <Checkbox
            label="Record the excess as a credit on the account"
            checked={allowCredit}
            onChange={(e) => setAllowCredit(e.target.checked)}
          />
        )}
      </form>
    </Modal>
  );
}
