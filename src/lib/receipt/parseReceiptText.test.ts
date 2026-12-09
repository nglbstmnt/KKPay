import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseReceiptText } from "./parseReceiptText.ts";

describe("parseReceiptText", () => {
  it("reads items and turns the gap to the printed total into extra charges", () => {
    const text = [
      "SAMGYUP HOUSE",
      "Table 12   Pax 4",
      "Unli Pork Set x4      2,396.00",
      "Cheese Add-on          180.00",
      "Soju x3                387.00",
      "SUBTOTAL             3,143.00",
      "Service Charge 10%     314.30",
      "TOTAL                3,457.30",
      "CASH                 4,000.00",
      "CHANGE                 542.70",
    ].join("\n");

    const receipt = parseReceiptText(text);
    assert.equal(receipt.merchant, "SAMGYUP HOUSE");
    assert.deepEqual(receipt.items.map((item) => item.amount), [2396, 180, 387]);
    assert.equal(receipt.items[0].name, "Unli Pork Set x4");
    assert.equal(receipt.extraCharges, 494.3);
  });

  it("uses fees and discounts when there is no printed total", () => {
    const receipt = parseReceiptText(["Halo-halo  150.00", "VAT 12%  18.00", "Discount  -10.00"].join("\n"));
    assert.deepEqual(receipt.items, [{ name: "Halo-halo", amount: 150 }]);
    assert.equal(receipt.extraCharges, 8);
  });

  it("returns no items for text that is not a receipt", () => {
    assert.deepEqual(parseReceiptText("hello world").items, []);
  });
});
