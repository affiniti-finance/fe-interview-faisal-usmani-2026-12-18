/**
 * Money formatting helpers.
 *
 * Values are stored and computed everywhere as signed integer cents. We only
 * convert to a floating-point dollar amount at the very last moment, for
 * display, inside these helpers.
 */

/**
 * Format signed integer cents as a localized currency string.
 *
 * @example formatCents(-8742)  // "-$87.42"
 * @example formatCents(320000) // "$3,200.00"
 */
export function formatCents(amountCents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amountCents / 100);
}

/**
 * Parse a user-typed, unsigned dollar amount into integer cents.
 * Uses string math, so there is no floating-point rounding.
 * Returns null for anything that is not a valid amount with at most 2 decimals.
 *
 * @example parseAmountToCents('1,234.5') // 123450
 * @example parseAmountToCents('0.1')     // 10
 * @example parseAmountToCents('1.234')   // null
 */
export function parseAmountToCents(input: string): number | null {
  const cleaned = input.trim().replace(/[$,\s]/g, '');
  const match = /^(\d+)(?:\.(\d{0,2}))?$|^\.(\d{1,2})$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1] ?? '0';
  const fraction = (match[2] ?? match[3] ?? '').padEnd(2, '0');
  const cents = Number(whole) * 100 + Number(fraction);
  return Number.isSafeInteger(cents) ? cents : null;
}

/**
 * Format unsigned integer cents as a plain amount for an input field.
 *
 * @example centsToAmountInput(123450) // "1234.50"
 */
export function centsToAmountInput(amountCents: number): string {
  const abs = Math.abs(amountCents);
  return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}
