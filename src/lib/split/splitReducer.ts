import { equalPercents, rebalancePercents } from "./allocation.ts";
import { getItemSharerIds } from "./breakdown.ts";
import type { Person, PersonId, ReceiptItem, SplitMode, SplitState } from "./types.ts";

/** A line read from a receipt photo, before it becomes an editable `ReceiptItem`. */
export interface ScannedItem {
  name: string;
  amount: number;
}

export type SplitAction =
  | { type: "setMerchant"; merchant: string }
  | { type: "loadReceipt"; merchant: string; items: ScannedItem[]; extraCharges: number }
  | { type: "loadDemo" }
  | { type: "clearReceipt" }
  | { type: "addItem" }
  | { type: "updateItem"; itemId: number; field: "name" | "amount"; value: string }
  | { type: "removeItem"; itemId: number }
  | { type: "toggleItemSharer"; itemId: number; personId: PersonId }
  | { type: "setItemPayer"; itemId: number; personId: PersonId | null }
  | { type: "setExtraCharges"; value: string }
  | { type: "setTipPercent"; value: string }
  | { type: "setMode"; mode: SplitMode; currentPercents: number[] }
  | { type: "addPerson" }
  | { type: "renamePerson"; personId: PersonId; name: string }
  | { type: "removePerson"; personId: PersonId }
  | { type: "restorePeopleNames"; names: string[] }
  | { type: "setPersonPercent"; personId: PersonId; percent: number }
  | { type: "togglePayer"; personId: PersonId }
  | { type: "setPaidOverride"; personId: PersonId; value: string };

const demoReceipt = {
  merchant: "Samgyup Night · Table 12",
  items: [
    { name: "Unli pork set ×4", amount: 2396 },
    { name: "Cheese add-on", amount: 180 },
    { name: "Soju ×3", amount: 387 },
    { name: "Iced tea pitcher", amount: 180 },
  ],
  extraCharges: 314.3,
};

const defaultNames = ["Ikaw", "Bea", "Migs", "Jas"];

/** Formats a scanned amount for an input field, e.g. 180 → "180.00". Used when loading receipts. */
function toAmountText(amount: number): string {
  return amount ? amount.toFixed(2) : "0";
}

/**
 * Turns scanned lines into editable items with fresh ids, shared by everyone and paid by the main payer.
 * Returns the items and the next free id. Used by `loadReceipt` and `loadDemo`.
 */
function createItems(scannedItems: ScannedItem[], firstId: number): { items: ReceiptItem[]; nextId: number } {
  const items = scannedItems.map((scannedItem, index) => ({
    id: firstId + index,
    name: scannedItem.name,
    amount: toAmountText(scannedItem.amount),
    sharedBy: null,
    paidBy: null,
  }));
  return { items, nextId: firstId + scannedItems.length };
}

/**
 * Builds the starting state: four sample people and the sample receipt,
 * with Ikaw left off the Soju to show the by-item split. Used as the splitter's initial state.
 */
export function createDemoState(): SplitState {
  const people: Person[] = defaultNames.map((name, index) => ({ id: index + 1, name, percent: 25 }));
  const { items, nextId } = createItems(demoReceipt.items, people.length + 1);
  const sojuItem = items[2];
  sojuItem.sharedBy = people.slice(1).map((person) => person.id);

  return {
    merchant: demoReceipt.merchant,
    items,
    extraCharges: toAmountText(demoReceipt.extraCharges),
    tipPercent: "0",
    mode: "byItem",
    people,
    payerIds: [people[0].id],
    paidOverrides: {},
    nextId,
  };
}

/** Applies a change to one item by id. Returns the new items array. Used by item actions. */
function updateItemById(items: ReceiptItem[], itemId: number, change: (item: ReceiptItem) => ReceiptItem): ReceiptItem[] {
  return items.map((item) => (item.id === itemId ? change(item) : item));
}

/**
 * Says whether a person can be taken off an item; every item keeps at least one sharer.
 * Returns true when removal is allowed. Used by the reducer and the item chips' hint.
 */
export function canRemoveSharer(item: ReceiptItem, personIds: PersonId[], personId: PersonId): boolean {
  const sharerIds = getItemSharerIds(item, personIds);
  return !(sharerIds.length === 1 && sharerIds[0] === personId);
}

/**
 * Adds or removes a person from an item's sharers, collapsing back to `null` (everyone) when all are on.
 * Returns the updated item. Used by `toggleItemSharer`.
 */
function toggleSharer(item: ReceiptItem, personIds: PersonId[], personId: PersonId): ReceiptItem {
  const sharerIds = getItemSharerIds(item, personIds);
  const nextSharerIds = sharerIds.includes(personId)
    ? sharerIds.filter((sharerId) => sharerId !== personId)
    : [...sharerIds, personId];
  return { ...item, sharedBy: nextSharerIds.length === personIds.length ? null : nextSharerIds };
}

/**
 * Removes a person and every reference to them: item sharers, item payers, main payers and typed amounts.
 * Returns the new state. Used by `removePerson`.
 */
function removePerson(state: SplitState, personId: PersonId): SplitState {
  if (state.people.length <= 1) return state;
  const remainingPeople = state.people.filter((person) => person.id !== personId);
  const items = state.items.map((item) => {
    const sharedBy = item.sharedBy?.filter((sharerId) => sharerId !== personId) ?? null;
    return {
      ...item,
      sharedBy: sharedBy && sharedBy.length > 0 ? sharedBy : null,
      paidBy: item.paidBy === personId ? null : item.paidBy,
    };
  });
  const payerIds = state.payerIds.filter((payerId) => payerId !== personId);
  const { [personId]: _removedOverride, ...paidOverrides } = state.paidOverrides;
  const people =
    state.mode === "custom" && remainingPeople.length > 0
      ? rebalancePercents(remainingPeople, remainingPeople[0].id, remainingPeople[0].percent)
      : remainingPeople;

  return {
    ...state,
    people,
    items,
    payerIds: payerIds.length > 0 ? payerIds : [people[0].id],
    paidOverrides,
  };
}

/**
 * Renames, adds or trims people to match names saved from an earlier visit, keeping existing ids.
 * Returns the new state. Used once after mount to restore the barkada from localStorage.
 */
function restorePeopleNames(state: SplitState, names: string[]): SplitState {
  if (names.length === 0) return state;
  const trimmedState = state.people
    .slice(names.length)
    .reduce((current, person) => removePerson(current, person.id), state);

  let nextId = trimmedState.nextId;
  const percents = equalPercents(names.length);
  const people: Person[] = names.map((name, index) => {
    const existingPerson = trimmedState.people[index];
    return existingPerson
      ? { ...existingPerson, name, percent: percents[index] }
      : { id: nextId++, name, percent: percents[index] };
  });
  return { ...trimmedState, people, nextId };
}

/**
 * Pure state transitions for the splitter. Returns the next state (or the same one when an action is refused).
 * Used with `useReducer` in the Splitter component.
 */
export function splitReducer(state: SplitState, action: SplitAction): SplitState {
  const personIds = state.people.map((person) => person.id);

  switch (action.type) {
    case "setMerchant":
      return { ...state, merchant: action.merchant };

    case "loadReceipt": {
      const { items, nextId } = createItems(action.items, state.nextId);
      return { ...state, merchant: action.merchant, items, extraCharges: toAmountText(action.extraCharges), tipPercent: "0", nextId };
    }

    case "loadDemo": {
      const { items, nextId } = createItems(demoReceipt.items, state.nextId);
      return { ...state, merchant: demoReceipt.merchant, items, extraCharges: toAmountText(demoReceipt.extraCharges), tipPercent: "0", nextId };
    }

    case "clearReceipt":
      return { ...state, merchant: "", items: [], extraCharges: "0", tipPercent: "0" };

    case "addItem":
      return {
        ...state,
        items: [...state.items, { id: state.nextId, name: "", amount: "", sharedBy: null, paidBy: null }],
        nextId: state.nextId + 1,
      };

    case "updateItem":
      return { ...state, items: updateItemById(state.items, action.itemId, (item) => ({ ...item, [action.field]: action.value })) };

    case "removeItem":
      return { ...state, items: state.items.filter((item) => item.id !== action.itemId) };

    case "toggleItemSharer": {
      const item = state.items.find((candidate) => candidate.id === action.itemId);
      if (!item || !canRemoveSharer(item, personIds, action.personId)) return state;
      return {
        ...state,
        mode: "byItem",
        items: updateItemById(state.items, action.itemId, (current) => toggleSharer(current, personIds, action.personId)),
      };
    }

    case "setItemPayer":
      return { ...state, items: updateItemById(state.items, action.itemId, (item) => ({ ...item, paidBy: action.personId })) };

    case "setExtraCharges":
      return { ...state, extraCharges: action.value };

    case "setTipPercent":
      return { ...state, tipPercent: action.value };

    case "setMode": {
      const percents = action.mode === "equal" ? equalPercents(state.people.length) : action.currentPercents;
      return { ...state, mode: action.mode, people: state.people.map((person, index) => ({ ...person, percent: percents[index] ?? 0 })) };
    }

    case "addPerson": {
      const newPerson: Person = { id: state.nextId, name: "", percent: 0 };
      const people = [...state.people, newPerson];
      return {
        ...state,
        people: state.mode === "custom" ? rebalancePercents(people, newPerson.id, 100 / people.length) : people,
        nextId: state.nextId + 1,
      };
    }

    case "renamePerson":
      return { ...state, people: state.people.map((person) => (person.id === action.personId ? { ...person, name: action.name } : person)) };

    case "removePerson":
      return removePerson(state, action.personId);

    case "restorePeopleNames":
      return restorePeopleNames(state, action.names);

    case "setPersonPercent":
      return { ...state, people: rebalancePercents(state.people, action.personId, action.percent) };

    case "togglePayer": {
      const isPayer = state.payerIds.includes(action.personId);
      if (isPayer && state.payerIds.length === 1) return state;
      if (!isPayer) return { ...state, payerIds: [...state.payerIds, action.personId] };
      const { [action.personId]: _removedOverride, ...paidOverrides } = state.paidOverrides;
      return { ...state, payerIds: state.payerIds.filter((payerId) => payerId !== action.personId), paidOverrides };
    }

    case "setPaidOverride":
      return { ...state, paidOverrides: { ...state.paidOverrides, [action.personId]: action.value } };
  }
}
