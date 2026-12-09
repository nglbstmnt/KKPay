/** Stable id for a person; survives renames and removals of other people. */
export type PersonId = number;

/** How the bill is divided between people. */
export type SplitMode = "equal" | "byItem" | "custom";

/** One member of the barkada sharing the bill. */
export interface Person {
  id: PersonId;
  name: string;
  /** Share of the bill in percent. Used directly in "custom" mode; derived in the other modes. */
  percent: number;
}

/** One line on the resibo. */
export interface ReceiptItem {
  id: number;
  name: string;
  /** Raw input text so a half-typed amount is never reformatted under the user. */
  amount: string;
  /** People sharing this item; `null` means everyone, including people added later. */
  sharedBy: PersonId[] | null;
  /** Person who paid for this item directly; `null` means the main payer(s) covered it. */
  paidBy: PersonId | null;
}

/** Everything the splitter needs to recompute a breakdown. */
export interface SplitState {
  merchant: string;
  items: ReceiptItem[];
  /** Service charge, VAT and other fees on top of the items, as raw input text. */
  extraCharges: string;
  /** Tip in percent of items plus extra charges, as raw input text. */
  tipPercent: string;
  mode: SplitMode;
  people: Person[];
  /** Main payers: they cover every item without a direct `paidBy`. Empty only while there are no people. */
  payerIds: PersonId[];
  /** Amount a main payer typed in for the items they covered; missing means "split the rest evenly". */
  paidOverrides: Partial<Record<PersonId, string>>;
  /** Next id to hand out for items and people. */
  nextId: number;
}

/** One money transfer that settles the bill. */
export interface Transfer {
  fromPersonId: PersonId;
  toPersonId: PersonId;
  amount: number;
}

/** Totals and per-person results derived from a `SplitState`. */
export interface Breakdown {
  itemsTotal: number;
  extraCharges: number;
  tipAmount: number;
  grandTotal: number;
  /** Percent of the bill each person carries, in `people` order. */
  percents: number[];
  /** Amount each person owes for what they consumed, in `people` order; sums exactly to `grandTotal`. */
  shares: number[];
  /** Amount each person actually paid at the counter. */
  paidByPerson: Map<PersonId, number>;
  /** Paid minus share, in `people` order: positive gets money back, negative owes. */
  netBalances: number[];
  transfers: Transfer[];
  /** Total paid by everyone minus the grand total; non-zero means the payments don't match the bill. */
  paymentGap: number;
}
