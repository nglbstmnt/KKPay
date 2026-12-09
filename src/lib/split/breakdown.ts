import { allocateCents, equalPercents } from "./allocation.ts";
import { fromCents, parseAmount, toCents } from "./money.ts";
import { settleBalances } from "./settlement.ts";
import type { Breakdown, PersonId, ReceiptItem, SplitState } from "./types.ts";

/**
 * Returns the ids of people sharing an item, ignoring ids of people who were removed.
 * Used for by-item shares, the "₱x bawat isa" label and the receipt photo.
 */
export function getItemSharerIds(item: ReceiptItem, personIds: PersonId[]): PersonId[] {
  if (!item.sharedBy) return personIds;
  return item.sharedBy.filter((personId) => personIds.includes(personId));
}

/** Sums every item amount on the resibo. Used for totals and by-item percents. */
export function sumItems(items: ReceiptItem[]): number {
  return items.reduce((sum, item) => sum + parseAmount(item.amount), 0);
}

/**
 * Derives each person's percent of the bill for the current mode.
 * By item: each item is split evenly among its sharers, then turned into a percent of all items.
 * Returns percents in `people` order. Used by `computeBreakdown`.
 */
function getPercents(state: SplitState, itemsTotal: number): number[] {
  const personIds = state.people.map((person) => person.id);
  if (state.mode === "equal") return equalPercents(personIds.length);
  if (state.mode === "custom") return state.people.map((person) => person.percent);
  if (itemsTotal <= 0) return equalPercents(personIds.length);

  const itemCostByPerson = new Map<PersonId, number>(personIds.map((personId) => [personId, 0]));
  for (const item of state.items) {
    const sharerIds = getItemSharerIds(item, personIds);
    if (sharerIds.length === 0) continue;
    const costPerSharer = parseAmount(item.amount) / sharerIds.length;
    for (const personId of sharerIds) {
      itemCostByPerson.set(personId, (itemCostByPerson.get(personId) ?? 0) + costPerSharer);
    }
  }
  return personIds.map((personId) => ((itemCostByPerson.get(personId) ?? 0) / itemsTotal) * 100);
}

/**
 * Works out what each person paid at the counter.
 * A person picked under an item's "Bayad" paid that item plus its share of fees and tip;
 * the main payers cover the rest, using their typed amounts or splitting it evenly.
 * Returns a map of person id to pesos. Used by `computeBreakdown`.
 */
function getPaidByPerson(state: SplitState, grandTotal: number, itemsTotal: number): Map<PersonId, number> {
  const personIds = state.people.map((person) => person.id);
  const paidByPerson = new Map<PersonId, number>();
  const addPayment = (personId: PersonId, amount: number) =>
    paidByPerson.set(personId, (paidByPerson.get(personId) ?? 0) + amount);

  const grossPerItemPeso = itemsTotal > 0 ? grandTotal / itemsTotal : 0;
  let directlyPaidCents = 0;
  for (const item of state.items) {
    if (item.paidBy === null || !personIds.includes(item.paidBy)) continue;
    const itemGrossCents = toCents(parseAmount(item.amount) * grossPerItemPeso);
    addPayment(item.paidBy, fromCents(itemGrossCents));
    directlyPaidCents += itemGrossCents;
  }

  const mainPayerIds = state.payerIds.filter((personId) => personIds.includes(personId));
  const typedPayerIds = mainPayerIds.filter((personId) => (state.paidOverrides[personId] ?? "") !== "");
  const autoPayerIds = mainPayerIds.filter((personId) => !typedPayerIds.includes(personId));

  let typedCents = 0;
  for (const personId of typedPayerIds) {
    const typedAmount = parseAmount(state.paidOverrides[personId] ?? "");
    addPayment(personId, typedAmount);
    typedCents += toCents(typedAmount);
  }

  const restCents = Math.max(0, toCents(grandTotal) - directlyPaidCents - typedCents);
  const autoShares = allocateCents(restCents, equalPercents(autoPayerIds.length));
  autoPayerIds.forEach((personId, index) => addPayment(personId, fromCents(autoShares[index])));
  return paidByPerson;
}

/**
 * Computes the full breakdown: totals, each person's percent and exact share,
 * what they paid, their balance and the transfers that settle it.
 * Returns a `Breakdown`. Used by the splitter UI, the copied summary and the receipt photo.
 */
export function computeBreakdown(state: SplitState): Breakdown {
  const itemsTotal = sumItems(state.items);
  const extraCharges = parseAmount(state.extraCharges);
  const tipAmount = ((itemsTotal + extraCharges) * parseAmount(state.tipPercent)) / 100;
  const grandTotal = fromCents(toCents(itemsTotal + extraCharges + tipAmount));

  const percents = getPercents(state, itemsTotal);
  const shares = allocateCents(toCents(grandTotal), percents).map(fromCents);
  const paidByPerson = getPaidByPerson(state, grandTotal, itemsTotal);

  const personIds = state.people.map((person) => person.id);
  const netBalances = personIds.map((personId, index) =>
    fromCents(toCents(paidByPerson.get(personId) ?? 0) - toCents(shares[index])),
  );
  const totalPaidCents = [...paidByPerson.values()].reduce((sum, amount) => sum + toCents(amount), 0);

  return {
    itemsTotal,
    extraCharges,
    tipAmount,
    grandTotal,
    percents,
    shares,
    paidByPerson,
    netBalances,
    transfers: settleBalances(personIds, netBalances),
    paymentGap: fromCents(totalPaidCents - toCents(grandTotal)),
  };
}
