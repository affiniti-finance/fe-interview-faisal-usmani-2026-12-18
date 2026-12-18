import { useState } from 'react';
import { AccountSummary } from './components/AccountSummary';
import { FilterSelect } from './components/FilterSelect';
import { SearchBar } from './components/SearchBar';
import { TransactionDetail } from './components/TransactionDetail';
import { TransactionList } from './components/TransactionList';
import {
  useTransactions,
  type StatusFilter,
  type TypeFilter,
} from './hooks/useTransactions';
import type { Transaction } from './types';

const STATUS_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'posted', label: 'Posted' },
  { value: 'declined', label: 'Declined' },
];

const TYPE_OPTIONS: readonly { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'purchase', label: 'Purchase' },
  { value: 'refund', label: 'Refund' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'fee', label: 'Fee' },
  { value: 'interest', label: 'Interest' },
];

export default function App() {
  const {
    transactions,
    results,
    query,
    onSearch,
    status,
    onStatusChange,
    type,
    onTypeChange,
  } = useTransactions();
  const [selected, setSelected] = useState<Transaction | null>(null);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Account Transactions</h1>
        <p className="account-meta">Account acct_8842 · USD</p>
      </header>

      <AccountSummary transactions={transactions} />

      <div className="toolbar">
        <SearchBar value={query} onChange={onSearch} />
        <FilterSelect
          label="Filter by status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={onStatusChange}
        />
        <FilterSelect
          label="Filter by type"
          value={type}
          options={TYPE_OPTIONS}
          onChange={onTypeChange}
        />
        <span className="result-count">{results.length} shown</span>
      </div>

      <div className="content">
        <TransactionList
          transactions={results}
          selectedId={selected?.id ?? null}
          onSelect={setSelected}
        />
        {selected && (
          <TransactionDetail
            transaction={selected}
            onClose={() => setSelected(null)}
          />
        )}
      </div>
    </div>
  );
}
