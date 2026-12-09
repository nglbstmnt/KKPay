import { getItemSharerIds } from "./breakdown.ts";
import { formatPercent, formatPeso, parseAmount } from "./money.ts";
import type { Breakdown, Person, SplitState } from "./types.ts";

/** Returns a person's display name, falling back to "Tropa N" when blank. Used across UI, summary and photo. */
export function getDisplayName(person: Person, index: number): string {
  return person.name.trim() || `Tropa ${index + 1}`;
}

/**
 * Builds the plain-text breakdown copied by "Singilin": totals, each person's share and payments,
 * then the transfers. Returns the text to paste in the GC.
 */
export function buildSummaryText(state: SplitState, breakdown: Breakdown): string {
  const personIds = state.people.map((person) => person.id);
  const nameById = new Map(state.people.map((person, index) => [person.id, getDisplayName(person, index)]));

  const personLines = state.people.map((person, index) => {
    const paidAmount = breakdown.paidByPerson.get(person.id) ?? 0;
    const itemsPaid = state.items.filter((item) => item.paidBy === person.id).map((item) => item.name || "Item");
    const paidNote = paidAmount > 0
      ? ` (nag-abono ${formatPeso(paidAmount)}${itemsPaid.length > 0 ? `: ${itemsPaid.join(", ")}` : ""})`
      : "";
    const itemsEaten = state.mode === "byItem"
      ? ` · ${state.items
          .filter((item) => parseAmount(item.amount) && getItemSharerIds(item, personIds).includes(person.id))
          .map((item) => item.name || "Item")
          .join(", ") || "walang item"}`
      : "";
    return `${getDisplayName(person, index)} · ${formatPercent(breakdown.percents[index])} · ${formatPeso(breakdown.shares[index])}${paidNote}${itemsEaten}`;
  });

  const transferLines = breakdown.transfers.length > 0
    ? breakdown.transfers.map(
        (transfer) => `${nameById.get(transfer.fromPersonId)} → ${nameById.get(transfer.toPersonId)}: ${formatPeso(transfer.amount)}`,
      )
    : ["Quits na lahat."];

  return [
    `KKPay · ${state.merchant || "Hatian"}`,
    `Total ${formatPeso(breakdown.grandTotal)} (items ${formatPeso(breakdown.itemsTotal)}, service/VAT ${formatPeso(breakdown.extraCharges)}, tip ${parseAmount(state.tipPercent)}%)`,
    "",
    ...personLines,
    "",
    "Bayaran:",
    ...transferLines,
    "",
    "Walang palibre dito.",
  ].join("\n");
}
