import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allocateCents, rebalancePercents } from "./allocation.ts";
import { computeBreakdown } from "./breakdown.ts";
import { settleBalances } from "./settlement.ts";
import { createDemoState, createEmptyState, splitReducer } from "./splitReducer.ts";
import type { SplitState } from "./types.ts";

/** Adds up a list of peso amounts in centavos to avoid float noise. Used by the assertions below. */
function sumPesos(amounts: number[]): number {
  return amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0) / 100;
}

describe("allocateCents", () => {
  it("keeps every centavo when the split is uneven", () => {
    const parts = allocateCents(10001, [25, 25, 25, 25]);
    assert.equal(parts.reduce((sum, part) => sum + part, 0), 10001);
    assert.deepEqual(parts, [2501, 2500, 2500, 2500]);
  });

  it("returns zeros when no one has a percent", () => {
    assert.deepEqual(allocateCents(500, [0, 0]), [0, 0]);
  });
});

describe("rebalancePercents", () => {
  it("scales the others so the total stays 100", () => {
    const people = [1, 2, 3, 4].map((id) => ({ id, name: "", percent: 25 }));
    const rebalanced = rebalancePercents(people, 2, 40);
    assert.equal(rebalanced[1].percent, 40);
    assert.ok(Math.abs(rebalanced.reduce((sum, person) => sum + person.percent, 0) - 100) < 1e-9);
    assert.ok(Math.abs(rebalanced[0].percent - 20) < 1e-9);
  });
});

describe("settleBalances", () => {
  it("pays the biggest creditor first and clears every debt", () => {
    const transfers = settleBalances([1, 2, 3], [100, -60, -40]);
    assert.deepEqual(transfers, [
      { fromPersonId: 2, toPersonId: 1, amount: 60 },
      { fromPersonId: 3, toPersonId: 1, amount: 40 },
    ]);
  });
});

describe("computeBreakdown with the demo receipt", () => {
  const demoState = createDemoState();

  it("splits by item and spreads the service charge by what each person had", () => {
    const breakdown = computeBreakdown(demoState);
    assert.equal(breakdown.grandTotal, 3457.3);
    assert.deepEqual(breakdown.shares, [757.9, 899.8, 899.8, 899.8]);
    assert.equal(sumPesos(breakdown.shares), breakdown.grandTotal);
  });

  it("has everyone except the payer owe the payer", () => {
    const breakdown = computeBreakdown(demoState);
    assert.equal(breakdown.paymentGap, 0);
    assert.deepEqual(
      breakdown.transfers.map((transfer) => transfer.toPersonId),
      [1, 1, 1],
    );
    assert.equal(sumPesos(breakdown.transfers.map((transfer) => transfer.amount)), 2699.4);
  });

  it("credits a direct item payer with the item plus its share of fees", () => {
    const sojuItemId = demoState.items[2].id;
    const state = splitReducer(demoState, { type: "setItemPayer", itemId: sojuItemId, personId: 2 });
    const breakdown = computeBreakdown(state);
    assert.equal(breakdown.paidByPerson.get(2), 425.7);
    assert.equal(breakdown.paidByPerson.get(1), 3031.6);
    assert.equal(breakdown.paymentGap, 0);
  });

  it("splits the rest evenly between several main payers", () => {
    const state = splitReducer(demoState, { type: "togglePayer", personId: 2 });
    const breakdown = computeBreakdown(state);
    assert.equal(breakdown.paidByPerson.get(1), 1728.65);
    assert.equal(breakdown.paidByPerson.get(2), 1728.65);
  });

  it("reports a gap when typed payments fall short", () => {
    let state: SplitState = splitReducer(demoState, { type: "togglePayer", personId: 2 });
    state = splitReducer(state, { type: "setPaidOverride", personId: 1, value: "1000" });
    state = splitReducer(state, { type: "setPaidOverride", personId: 2, value: "1000" });
    assert.equal(computeBreakdown(state).paymentGap, -1457.3);
  });
});

describe("new hatian", () => {
  it("starts with no items and no barkada", () => {
    const state = createEmptyState();
    const breakdown = computeBreakdown(state);
    assert.deepEqual(state.items, []);
    assert.deepEqual(state.people, []);
    assert.deepEqual(state.payerIds, []);
    assert.equal(breakdown.grandTotal, 0);
    assert.deepEqual(breakdown.transfers, []);
  });

  it("makes the first person added the payer", () => {
    let state = splitReducer(createEmptyState(), { type: "addPerson" });
    state = splitReducer(state, { type: "addPerson" });
    assert.deepEqual(state.people.map((person) => person.id), [1, 2]);
    assert.deepEqual(state.payerIds, [1]);
  });

  it("can remove everyone, then picks a new payer when someone is added", () => {
    let state = splitReducer(createEmptyState(), { type: "addPerson" });
    state = splitReducer(state, { type: "removePerson", personId: 1 });
    assert.deepEqual(state.people, []);
    assert.deepEqual(state.payerIds, []);
    state = splitReducer(state, { type: "addPerson" });
    assert.deepEqual(state.payerIds, [2]);
  });

  it("handles items with nobody to split them yet", () => {
    let state = splitReducer(createEmptyState(), { type: "addItem" });
    state = splitReducer(state, { type: "updateItem", itemId: state.items[0].id, field: "amount", value: "150" });
    const breakdown = computeBreakdown(state);
    assert.equal(breakdown.grandTotal, 150);
    assert.deepEqual(breakdown.shares, []);
    assert.deepEqual(breakdown.transfers, []);
  });

  it("loads the full sample on request", () => {
    const withFriend = splitReducer(createEmptyState(), { type: "addPerson" });
    assert.deepEqual(splitReducer(withFriend, { type: "loadDemo" }), createDemoState());
  });
});

describe("splitReducer", () => {
  it("never removes the last person sharing an item", () => {
    const demoState = createDemoState();
    const itemId = demoState.items[0].id;
    let state = demoState;
    for (const personId of [1, 2, 3]) {
      state = splitReducer(state, { type: "toggleItemSharer", itemId, personId });
    }
    const unchanged = splitReducer(state, { type: "toggleItemSharer", itemId, personId: 4 });
    assert.equal(unchanged, state);
    assert.deepEqual(state.items[0].sharedBy, [4]);
  });

  it("keeps at least one main payer", () => {
    const demoState = createDemoState();
    assert.equal(splitReducer(demoState, { type: "togglePayer", personId: 1 }), demoState);
  });

  it("cleans up references when a person is removed", () => {
    let state = createDemoState();
    const sojuItemId = state.items[2].id;
    state = splitReducer(state, { type: "setItemPayer", itemId: sojuItemId, personId: 3 });
    state = splitReducer(state, { type: "removePerson", personId: 3 });
    assert.equal(state.items[2].paidBy, null);
    assert.deepEqual(state.items[2].sharedBy, [2, 4]);
    assert.equal(sumPesos(computeBreakdown(state).shares), 3457.3);
  });
});
