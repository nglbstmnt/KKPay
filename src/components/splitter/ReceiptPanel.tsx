"use client";

import { useState } from "react";
import { formatPeso } from "@/lib/split/money";
import { ItemRow } from "./ItemRow";
import type { SplitterPanelProps } from "./panelProps";
import { ReceiptCapture } from "./ReceiptCapture";

const byItemHint = 'Tap ang pangalan para tanggalin o isama sa item. Sa "Bayad", piliin kung sino ang nagbayad nito.';
const otherModeHint = "Per item ba? Tap ang pangalan sa item para lumipat sa By item.";
const lastSharerHint = "Kailangan may kahit isang sisingilin sa bawat item.";

/**
 * Step 1 · Resibo: receipt capture, the total card, editable items, and fees.
 * Used as the left column of the splitter.
 */
export function ReceiptPanel({ state, breakdown, dispatch }: SplitterPanelProps) {
  const [itemsHint, setItemsHint] = useState<string | null>(null);
  const isByItem = state.mode === "byItem";

  return (
    <section className="panel" aria-labelledby="receipt-heading">
      <div className="panel-head">
        <h2 id="receipt-heading">Resibo</h2>
        <span className="step">1 sa 3</span>
      </div>

      <ReceiptCapture
        onScanned={(receipt) => dispatch({ type: "loadReceipt", ...receipt })}
        onLoadDemo={() => dispatch({ type: "loadDemo" })}
      />

      <div className="total-card">
        <input
          className="merchant-input"
          value={state.merchant}
          placeholder="Saan kumain?"
          aria-label="Pangalan ng kainan"
          onChange={(event) => dispatch({ type: "setMerchant", merchant: event.target.value })}
        />
        <span className="money total-amount">{formatPeso(breakdown.grandTotal)}</span>
        <div className="total-math">
          <span>Items {formatPeso(breakdown.itemsTotal)}</span>
          <span>Service/VAT {formatPeso(breakdown.extraCharges)}</span>
          <span>Tip {formatPeso(breakdown.tipAmount)}</span>
        </div>
      </div>

      <div className="items-head">
        <h3>Items</h3>
        <p className="hint" role="status">{itemsHint ?? (isByItem ? byItemHint : otherModeHint)}</p>
      </div>

      <div className={`items${isByItem ? "" : " is-inactive"}`}>
        {state.items.length === 0 && <p className="hint">Wala pang items. I-scan ang resibo o mag-type.</p>}
        {state.items.map((item, index) => (
          <ItemRow
            key={item.id}
            item={item}
            position={index + 1}
            people={state.people}
            dispatch={(action) => {
              setItemsHint(null);
              dispatch(action);
            }}
            onLastSharerRefused={() => setItemsHint(lastSharerHint)}
          />
        ))}
      </div>
      <button className="text-button" type="button" onClick={() => dispatch({ type: "addItem" })}>+ Dagdag item</button>

      <div className="fees">
        <label className="field">
          Service charge, VAT, iba pa (₱)
          <input className="field-input is-money" inputMode="decimal" value={state.extraCharges} onChange={(event) => dispatch({ type: "setExtraCharges", value: event.target.value })} />
        </label>
        <label className="field">
          Tip (%)
          <input className="field-input is-money" inputMode="decimal" value={state.tipPercent} onChange={(event) => dispatch({ type: "setTipPercent", value: event.target.value })} />
        </label>
      </div>
    </section>
  );
}
