import { parseAmount } from "../split/money.ts";
import type { ScannedItem } from "../split/splitReducer.ts";

/** What the OCR text of a receipt turned into. */
export interface ParsedReceipt {
  merchant: string;
  items: ScannedItem[];
  /** Service charge, VAT and similar fees minus discounts, or the gap up to the printed total. */
  extraCharges: number;
}

const amountAtLineEnd = /^(.*?)[\s.:]*(?:₱|PHP|P)?\s*(-?\d{1,3}(?:,\d{3})+(?:\.\d{2})?|-?\d+\.\d{2})\s*$/i;
const totalPattern = /\b(grand\s*total|total\s*due|amount\s*due|total|balance\s*due)\b/i;
const subtotalPattern = /\b(sub\s*-?\s*total)\b/i;
const feePattern = /\b(service\s*charge|svc|s\/c|vat|tax|sc)\b/i;
const discountPattern = /\b(discount|less|senior|pwd)\b/i;
const ignoredPattern = /\b(cash|change|tendered|card|gcash|maya|visa|mastercard|vatable|vat-?exempt|zero-?rated|tin|or\s*no|invoice|table|qty|pax)\b/i;

/** Cleans an item name read by OCR: trims stray symbols and caps the length. Used by `parseReceiptText`. */
function cleanItemName(rawName: string): string {
  return rawName.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9)×x%]+$/g, "").replace(/\s{2,}/g, " ").slice(0, 60) || "Item";
}

/**
 * Picks the merchant from the first readable line that has letters and no amount.
 * Returns an empty string when none is found. Used by `parseReceiptText`.
 */
function findMerchant(lines: string[]): string {
  const merchantLine = lines.slice(0, 5).find((line) => /[A-Za-z]{3,}/.test(line) && !amountAtLineEnd.test(line));
  return merchantLine ? merchantLine.slice(0, 60) : "";
}

/**
 * Turns raw OCR text into items, fees and the merchant name.
 * Lines ending in an amount become items unless they look like totals, fees, discounts or payment lines.
 * When a printed total is larger than the items, the difference becomes the extra charges.
 * Returns a `ParsedReceipt`. Used by `scanReceipt` after Tesseract reads the photo.
 */
export function parseReceiptText(text: string): ParsedReceipt {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const items: ScannedItem[] = [];
  let feesTotal = 0;
  let printedTotal = 0;

  for (const line of lines) {
    const match = amountAtLineEnd.exec(line);
    if (!match) continue;
    const [, label, amountText] = match;
    const amount = parseAmount(amountText);

    if (subtotalPattern.test(label)) continue;
    if (totalPattern.test(label)) {
      printedTotal = Math.max(printedTotal, amount);
      continue;
    }
    if (ignoredPattern.test(label)) continue;
    if (discountPattern.test(label)) {
      feesTotal -= Math.abs(amount);
      continue;
    }
    if (feePattern.test(label)) {
      feesTotal += amount;
      continue;
    }
    if (amount > 0) items.push({ name: cleanItemName(label), amount });
  }

  const itemsTotal = items.reduce((sum, item) => sum + item.amount, 0);
  const extraCharges = printedTotal > itemsTotal
    ? Math.round((printedTotal - itemsTotal) * 100) / 100
    : Math.max(0, Math.round(feesTotal * 100) / 100);

  return { merchant: findMerchant(lines), items, extraCharges };
}
