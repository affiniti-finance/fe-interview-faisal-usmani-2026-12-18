import type {
  MerchantCategory,
  TransactionInput,
  TransactionStatus,
  TransactionType,
} from '../types';

/**
 * Runtime lists of the union values in `types.ts`.
 *
 * The `Record<Union, true>` shape makes the compiler fail if a union member
 * is added or removed without an update here.
 */
const statusMap: Record<TransactionStatus, true> = {
  pending: true,
  posted: true,
  declined: true,
};

const typeMap: Record<TransactionType, true> = {
  purchase: true,
  refund: true,
  transfer: true,
  fee: true,
  interest: true,
};

const categoryMap: Record<MerchantCategory, true> = {
  groceries: true,
  travel: true,
  dining: true,
  payroll: true,
  utilities: true,
  entertainment: true,
  shopping: true,
  health: true,
  transfer: true,
  income: true,
  fees: true,
};

export const TRANSACTION_STATUSES = Object.keys(statusMap) as TransactionStatus[];
export const TRANSACTION_TYPES = Object.keys(typeMap) as TransactionType[];
export const MERCHANT_CATEGORIES = Object.keys(categoryMap) as MerchantCategory[];

function isKeyOf<T extends string>(map: Record<T, true>, value: unknown): value is T {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(map, value);
}

/**
 * Validate and normalize a create/update request body at the API boundary.
 * Returns null if any field is missing or has a value outside its union.
 */
export function parseTransactionInput(value: unknown): TransactionInput | null {
  if (typeof value !== 'object' || value === null) return null;
  const t = value as Record<string, unknown>;
  const description = typeof t.description === 'string' ? t.description.trim() : '';
  const createdAtMs = typeof t.createdAt === 'string' ? Date.parse(t.createdAt) : NaN;
  if (
    description === '' ||
    !Number.isSafeInteger(t.amountCents) ||
    typeof t.currency !== 'string' ||
    !/^[A-Z]{3}$/.test(t.currency) ||
    !isKeyOf(statusMap, t.status) ||
    !isKeyOf(typeMap, t.type) ||
    !isKeyOf(categoryMap, t.merchantCategory) ||
    Number.isNaN(createdAtMs)
  ) {
    return null;
  }
  return {
    description,
    amountCents: t.amountCents as number,
    currency: t.currency,
    status: t.status,
    type: t.type,
    merchantCategory: t.merchantCategory,
    createdAt: new Date(createdAtMs).toISOString(),
  };
}

export type Direction = 'debit' | 'credit';

const DEBIT_TYPES: TransactionType[] = ['transfer'];
const DEBIT_CATEGORIES: MerchantCategory[] = ['transfer', 'income', 'payroll'];

/** The types the form offers for each direction. Credit gets every type that debit does not. */
export const TYPES_BY_DIRECTION: Record<Direction, TransactionType[]> = {
  debit: DEBIT_TYPES,
  credit: TRANSACTION_TYPES.filter((t) => !DEBIT_TYPES.includes(t)),
};

/** The categories the form offers for each direction. Credit gets every category that debit does not. */
export const CATEGORIES_BY_DIRECTION: Record<Direction, MerchantCategory[]> = {
  debit: DEBIT_CATEGORIES,
  credit: MERCHANT_CATEGORIES.filter((c) => !DEBIT_CATEGORIES.includes(c)),
};
