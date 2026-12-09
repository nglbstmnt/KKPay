const pesoFormatter = new Intl.NumberFormat("en-PH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Parses user or OCR text such as "₱1,234.50" into a number.
 * Returns 0 for empty or unreadable input. Used for every amount field.
 */
export function parseAmount(text: string): number {
  const value = Number.parseFloat(text.replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(value) ? value : 0;
}

/** Converts pesos to whole centavos so sums stay exact. Used by allocation and settlement. */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/** Converts whole centavos back to pesos. Counterpart of `toCents`. */
export function fromCents(cents: number): number {
  return cents / 100;
}

/** Formats pesos as "₱1,234.50" for display, summaries and the receipt photo. */
export function formatPeso(amount: number): string {
  return `₱${pesoFormatter.format(fromCents(toCents(amount)))}`;
}

/** Rounds a percent to one decimal for display, e.g. 21.93 → 21.9. Used in labels and summaries. */
export function formatPercent(percent: number): string {
  return `${Math.round(percent * 10) / 10}%`;
}
