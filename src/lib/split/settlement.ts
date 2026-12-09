import { fromCents, toCents } from "./money.ts";
import type { PersonId, Transfer } from "./types.ts";

/**
 * Turns net balances (paid minus share) into a short list of transfers:
 * the biggest debtor pays the biggest creditor until everyone is quits.
 * Returns transfers in pesos. Used by `computeBreakdown` for "Sino magbabayad kanino".
 */
export function settleBalances(personIds: PersonId[], netBalances: number[]): Transfer[] {
  const balances = personIds.map((personId, index) => ({
    personId,
    cents: toCents(netBalances[index] ?? 0),
  }));
  const creditors = balances.filter((entry) => entry.cents > 0).sort((a, b) => b.cents - a.cents);
  const debtors = balances.filter((entry) => entry.cents < 0).sort((a, b) => a.cents - b.cents);

  const transfers: Transfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const transferCents = Math.min(-debtor.cents, creditor.cents);

    transfers.push({
      fromPersonId: debtor.personId,
      toPersonId: creditor.personId,
      amount: fromCents(transferCents),
    });
    debtor.cents += transferCents;
    creditor.cents -= transferCents;
    if (debtor.cents === 0) debtorIndex += 1;
    if (creditor.cents === 0) creditorIndex += 1;
  }
  return transfers;
}
