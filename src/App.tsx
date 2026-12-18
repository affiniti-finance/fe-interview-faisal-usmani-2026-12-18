import { useState } from 'react';
import { AccountSummary } from './components/AccountSummary';
import { FilterSelect } from './components/FilterSelect';
import { Modal } from './components/Modal';
import { SearchBar } from './components/SearchBar';
import { TransactionDetail } from './components/TransactionDetail';
import { TransactionForm } from './components/TransactionForm';
import { TransactionList } from './components/TransactionList';
import {
  useTransactions,
  type StatusFilter,
  type TypeFilter,
} from './hooks/useTransactions';
import type { Transaction } from './types';

type FormState = { mode: 'create' } | { mode: 'edit'; id: string } | null;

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
    createTransaction,
    updateTransaction,
    deleteTransaction,
  } = useTransactions();
  // Keep the id, not the object, so the panel shows the latest data after an edit.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(null);

  const selected = transactions.find((t) => t.id === selectedId) ?? null;
  const editing =
    form?.mode === 'edit' ? transactions.find((t) => t.id === form.id) : undefined;

  const handleDelete = async (transaction: Transaction) => {
    if (!window.confirm(`Delete "${transaction.description}"? You cannot undo this.`)) {
      return;
    }
    try {
      await deleteTransaction(transaction.id);
      if (selectedId === transaction.id) setSelectedId(null);
      if (form?.mode === 'edit' && form.id === transaction.id) setForm(null);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not delete the transaction.');
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Account Transactions</h1>
          <p className="account-meta">Account acct_8842 · USD</p>
        </div>
        <button
          type="button"
          className="button button--primary"
          onClick={() => setForm({ mode: 'create' })}
        >
          New transaction
        </button>
      </header>

      <AccountSummary transactions={transactions} />

      {form?.mode === 'create' && (
        <Modal title="New transaction" onClose={() => setForm(null)}>
          <TransactionForm
            onSubmit={async (input) => {
              await createTransaction(input);
              setForm(null);
            }}
            onCancel={() => setForm(null)}
          />
        </Modal>
      )}
      {editing && (
        <Modal key={editing.id} title="Edit transaction" onClose={() => setForm(null)}>
          <TransactionForm
            initial={editing}
            onSubmit={async (input) => {
              await updateTransaction(editing.id, input);
              setForm(null);
            }}
            onCancel={() => setForm(null)}
          />
        </Modal>
      )}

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
          selectedId={selectedId}
          onSelect={(t) => setSelectedId(t.id)}
          onEdit={(t) => setForm({ mode: 'edit', id: t.id })}
          onDelete={handleDelete}
        />
        {selected && (
          <TransactionDetail
            transaction={selected}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>
    </div>
  );
}
