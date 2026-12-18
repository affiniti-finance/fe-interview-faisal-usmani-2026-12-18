import { useEffect, useMemo, useState } from 'react';
import { debounce } from '../lib/debounce';
import type {
  Transaction,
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
}

/**
 * Owns the account's transactions, the description search and the
 * status/type filters.
 *
 * Searching is debounced so we don't re-filter on every keystroke.
 * The filters apply on top of the search results immediately.
 */
export function useTransactions(): UseTransactions {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Transaction[]>([]);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [type, setType] = useState<TypeFilter>('all');

  useEffect(() => {
    let active = true;
    fetch('/api/transactions')
      .then((res) => res.json())
      .then((data: Transaction[]) => {
        if (!active) return;
        setTransactions(data);
        setSearchResults(data);
      });
    return () => {
      active = false;
    };
  }, []);

  const debouncedSearch = useMemo(
    () =>
      debounce((q: string) => {
        const term = q.trim().toLowerCase();
        const next = term
          ? transactions.filter((t) =>
              t.description.toLowerCase().includes(term),
            )
          : transactions;
        setSearchResults(next);
      }, 250),
    [transactions],
  );

  const onSearch = (value: string) => {
    setQuery(value);
    debouncedSearch(query);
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

  return {
    transactions,
    results,
    query,
    onSearch,
    status,
    onStatusChange: setStatus,
    type,
    onTypeChange: setType,
  };
}
