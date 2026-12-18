import { useState, type FormEvent } from 'react';
import { centsToAmountInput, parseAmountToCents } from '../lib/money';
import {
  CATEGORIES_BY_DIRECTION,
  TRANSACTION_STATUSES,
  TYPES_BY_DIRECTION,
  type Direction,
} from '../lib/transactionOptions';
import type {
  MerchantCategory,
  Transaction,
  TransactionInput,
  TransactionStatus,
  TransactionType,
} from '../types';

interface TransactionFormProps {
  /** The row to edit. Omit to create a new transaction. */
  initial?: Transaction;
  onSubmit: (input: TransactionInput) => Promise<unknown>;
  onCancel: () => void;
}

/**
 * The allowed options, plus the current value if it is not allowed. An edited
 * row can have an older pair (e.g. a seed row). Keep it visible, so the form
 * does not change it without the user's action.
 */
function withCurrent<T extends string>(allowed: T[], current: T): T[] {
  return allowed.includes(current) ? allowed : [current, ...allowed];
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO timestamp → value for <input type="date"> in local time ("YYYY-MM-DD"). */
function toLocalDateValue(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** ISO timestamp → value for <input type="time"> in local time ("HH:mm"). */
function toLocalTimeValue(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TransactionForm({ initial, onSubmit, onCancel }: TransactionFormProps) {
  const [description, setDescription] = useState(initial?.description ?? '');
  const [direction, setDirection] = useState<Direction>(
    initial && initial.amountCents > 0 ? 'credit' : 'debit',
  );
  const typeOptions = TYPES_BY_DIRECTION[direction];
  const categoryOptions = CATEGORIES_BY_DIRECTION[direction];
  const [amount, setAmount] = useState(
    initial ? centsToAmountInput(initial.amountCents) : '',
  );
  const [status, setStatus] = useState<TransactionStatus>(initial?.status ?? 'pending');
  const [type, setType] = useState<TransactionType>(initial?.type ?? typeOptions[0]);
  const [category, setCategory] = useState<MerchantCategory>(
    initial?.merchantCategory ?? categoryOptions[0],
  );

  // A new direction has its own types and categories. Reset a value that the
  // new direction does not allow.
  const changeDirection = (next: Direction) => {
    setDirection(next);
    if (!TYPES_BY_DIRECTION[next].includes(type)) setType(TYPES_BY_DIRECTION[next][0]);
    if (!CATEGORIES_BY_DIRECTION[next].includes(category)) {
      setCategory(CATEGORIES_BY_DIRECTION[next][0]);
    }
  };
  // Separate date and time inputs: Chrome's datetime-local picker stays open
  // after a date click, because it waits for a time too.
  const [initialIso] = useState(() => initial?.createdAt ?? new Date().toISOString());
  const [date, setDate] = useState(() => toLocalDateValue(initialIso));
  const [time, setTime] = useState(() => toLocalTimeValue(initialIso));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = initial !== undefined;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cents = parseAmountToCents(amount);
    if (description.trim() === '') {
      setError('Enter a description.');
      return;
    }
    if (cents === null || cents === 0) {
      setError('Enter an amount greater than 0, with at most 2 decimals.');
      return;
    }
    // A date-only string parses as UTC. "YYYY-MM-DDTHH:mm" has no zone, so
    // `new Date` reads it as local time, which is what the user picked.
    const createdAt = new Date(`${date}T${time}`);
    if (!date || !time || Number.isNaN(createdAt.getTime())) {
      setError('Enter a valid date and time.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        description: description.trim(),
        amountCents: direction === 'debit' ? -cents : cents,
        currency: initial?.currency ?? 'USD',
        status,
        type,
        merchantCategory: category,
        createdAt: createdAt.toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the transaction.');
      setSubmitting(false);
    }
  };

  return (
    <form className="txn-form" onSubmit={handleSubmit} aria-label={isEdit ? 'Edit transaction' : 'New transaction'}>
      <div className="txn-form-grid">
        <label className="txn-form-field txn-form-field--wide">
          <span>Description</span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </label>

        <label className="txn-form-field">
          <span>Direction</span>
          <select value={direction} onChange={(e) => changeDirection(e.target.value as Direction)}>
            <option value="debit">Debit (money out)</option>
            <option value="credit">Credit (money in)</option>
          </select>
        </label>

        <label className="txn-form-field">
          <span>Amount ({initial?.currency ?? 'USD'})</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>

        <label className="txn-form-field">
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as TransactionStatus)}>
            {TRANSACTION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>

        <label className="txn-form-field">
          <span>Type</span>
          <select value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
            {withCurrent(typeOptions, type).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>

        <label className="txn-form-field txn-form-field--wide">
          <span>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value as MerchantCategory)}>
            {withCurrent(categoryOptions, category).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>

        <label className="txn-form-field">
          <span>Date</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>

        <label className="txn-form-field">
          <span>Time</span>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
          />
        </label>
      </div>

      {error && (
        <p className="txn-form-error" role="alert">
          {error}
        </p>
      )}

      <div className="txn-form-actions">
        <button type="button" className="button" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="button button--primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add transaction'}
        </button>
      </div>
    </form>
  );
}
