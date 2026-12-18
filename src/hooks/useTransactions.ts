import { useEffect, useMemo, useState } from 'react';
import { debounce } from '../lib/debounce';
import type {
  Transaction,
  TransactionInput,
  TransactionStatus,
  TransactionType,
} from '../types';

export type StatusFilter = TransactionStatus | 'all';
export type TypeFilter = TransactionType | 'all';

export interface UseTransactions {
  /** The full account, unfiltered. */
  transactions: Transaction[];
  /** The rows that match the current search query and filters. */
  results: Transaction[];
  /** Current value of the search box. */
  query: string;
  /** Update the search query. */
  onSearch: (value: string) => void;
  /** Current status filter. */
  status: StatusFilter;
  /** Update the status filter. */
  onStatusChange: (value: StatusFilter) => void;
  /** Current type filter. */
  type: TypeFilter;
  /** Update the type filter. */
  onTypeChange: (value: TypeFilter) => void;
  /** Create a transaction. Rejects if the server refuses it. */
  createTransaction: (input: TransactionInput) => Promise<Transaction>;
  /** Replace a transaction's fields. Rejects if the server refuses it. */
  updateTransaction: (id: string, input: TransactionInput) => Promise<Transaction>;
  /** Delete a transaction. Rejects if the server refuses it. */
  deleteTransaction: (id: string) => Promise<void>;
}

function newestFirst(a: Transaction, b: Transaction): number {
  return b.createdAt.localeCompare(a.createdAt);
}

async function sendJson(url: string, method: string, body?: unknown): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? `Request failed (${res.status})`);
  }
  return res;
}

/**
 * Owns the account's transactions, the description search, the
 * status/type filters, and the create / update / delete calls.
 *
 * Searching is debounced so we don't re-filter on every keystroke.
 * The filters apply on top of the search results immediately. The
 * results are derived from `transactions`, so they stay current after a
 * create, update or delete.
 */
export function useTransactions(): UseTransactions {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [type, setType] = useState<TypeFilter>('all');

  useEffect(() => {
    let active = true;
    fetch('/api/transactions')
      .then((res) => res.json())
      .then((data: Transaction[]) => {
        if (!active) return;
        setTransactions(data);
      });
    return () => {
      active = false;
    };
  }, []);

  const debouncedSetQuery = useMemo(
    () => debounce(setDebouncedQuery, 250),
    [],
  );

  const searchResults = useMemo(() => {
    const term = debouncedQuery.trim().toLowerCase();
    return term
      ? transactions.filter((t) => t.description.toLowerCase().includes(term))
      : transactions;
  }, [transactions, debouncedQuery]);

  const onSearch = (value: string) => {
    setQuery(value);
    debouncedSetQuery(value);
  };

  const results = useMemo(
    () =>
      searchResults.filter(
        (t) =>
          (status === 'all' || t.status === status) &&
          (type === 'all' || t.type === type),
      ),
    [searchResults, status, type],
  );

  const createTransaction = async (input: TransactionInput) => {
    const res = await sendJson('/api/transactions', 'POST', input);
    const created: Transaction = await res.json();
    setTransactions((prev) => [...prev, created].sort(newestFirst));
    return created;
  };

  const updateTransaction = async (id: string, input: TransactionInput) => {
    const res = await sendJson(`/api/transactions/${encodeURIComponent(id)}`, 'PUT', input);
    const updated: Transaction = await res.json();
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? updated : t)).sort(newestFirst),
    );
    return updated;
  };

  const deleteTransaction = async (id: string) => {
    await sendJson(`/api/transactions/${encodeURIComponent(id)}`, 'DELETE');
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  return {
    transactions,
    results,
    query,
    onSearch,
    status,
    onStatusChange: setStatus,
    type,
    onTypeChange: setType,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  };
}
