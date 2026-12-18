import 'react-router';
import { randomUUID } from 'node:crypto';
import { createRequestHandler } from '@react-router/express';
import express from 'express';
import { seedTransactions } from '../src/data/seed';
import { parseTransactionInput } from '../src/lib/transactionOptions';
import type { Transaction } from '../src/types';

export const app = express();

app.use(express.json());

/**
 * In-memory store. It resets when the server restarts, and in development
 * when Vite reloads this module after an edit.
 */
let transactions: Transaction[] = [...seedTransactions];

function newestFirst(a: Transaction, b: Transaction): number {
  return b.createdAt.localeCompare(a.createdAt);
}

app.get('/api/transactions', async (_req, res) => {

  await new Promise(resolve => setTimeout(resolve, 500));

  res.json([...transactions].sort(newestFirst));
});

app.post('/api/transactions', (req, res) => {
  const input = parseTransactionInput(req.body);
  if (!input) {
    res.status(400).json({ error: 'Invalid transaction' });
    return;
  }
  const created: Transaction = { id: `txn_${randomUUID()}`, ...input };
  transactions = [...transactions, created];
  res.status(201).json(created);
});

app.put('/api/transactions/:id', (req, res) => {
  const { id } = req.params;
  if (!transactions.some((t) => t.id === id)) {
    res.status(404).json({ error: 'Transaction not found' });
    return;
  }
  const input = parseTransactionInput(req.body);
  if (!input) {
    res.status(400).json({ error: 'Invalid transaction' });
    return;
  }
  const updated: Transaction = { id, ...input };
  transactions = transactions.map((t) => (t.id === id ? updated : t));
  res.json(updated);
});

app.delete('/api/transactions/:id', (req, res) => {
  const { id } = req.params;
  if (!transactions.some((t) => t.id === id)) {
    res.status(404).json({ error: 'Transaction not found' });
    return;
  }
  transactions = transactions.filter((t) => t.id !== id);
  res.status(204).end();
});

app.use(
  createRequestHandler({
    build: () => import('virtual:react-router/server-build'),
  }),
);
