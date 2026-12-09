"use client";

import { useState } from "react";
import { createReceiptPhoto } from "@/lib/photo/createReceiptPhoto";
import { formatPeso } from "@/lib/split/money";
import { buildSummaryText, getDisplayName } from "@/lib/split/summary";
import type { SplitterPanelProps } from "./panelProps";
import { PhotoDialog } from "./PhotoDialog";

/**
 * Step 3 · Singilan: who pays whom, a payment-gap warning, and the copy, photo and reset actions.
 * Used at the bottom of the splitter's right column.
 */
export function SingilanPanel({ state, breakdown, dispatch }: SplitterPanelProps) {
  const [toast, setToast] = useState("");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [isMakingPhoto, setIsMakingPhoto] = useState(false);

  const nameById = new Map(state.people.map((person, index) => [person.id, getDisplayName(person, index)]));
  const totalToCollect = breakdown.transfers.reduce((sum, transfer) => sum + transfer.amount, 0);
  const debtorCount = breakdown.netBalances.filter((balance) => balance < -0.004).length;
  const hasBill = breakdown.grandTotal > 0;

  /** Shows a short message under the buttons for a few seconds. */
  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  }

  /** Copies the plain-text breakdown for the GC, reporting success or a blocked clipboard. */
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildSummaryText(state, breakdown));
      showToast("Copied! I-paste na sa GC.");
    } catch {
      showToast("Hindi ma-copy dito. Piliin at kopyahin na lang mano-mano.");
    }
  }

  /** Draws the receipt photo and opens the preview dialog. */
  async function handleMakePhoto() {
    setIsMakingPhoto(true);
    try {
      setPhoto(await createReceiptPhoto(state, breakdown));
    } catch (error) {
      console.error("Receipt photo failed", error);
      showToast("Hindi nagawa ang photo. Subukan ulit.");
    } finally {
      setIsMakingPhoto(false);
    }
  }

  const nudge = !hasBill
    ? "Lagyan ng items para may masingil."
    : debtorCount === 0
      ? "Bayad na lahat!"
      : `${debtorCount} ang may utang${state.payerIds.length > 1 ? `, ${state.payerIds.length} ang nag-abono` : ""}. Ehem.`;

  return (
    <section className="panel singilan" aria-labelledby="singilan-heading">
      <div className="panel-head">
        <h2 id="singilan-heading">Singilan</h2>
        <span className="step">3 sa 3</span>
      </div>

      {hasBill && Math.abs(breakdown.paymentGap) > 0.004 && (
        <p className="warning">
          {breakdown.paymentGap < 0 ? "Kulang" : "Sobra"} ng {formatPeso(Math.abs(breakdown.paymentGap))} ang abono kumpara sa total. I-check ang inabono.
        </p>
      )}
      <div className="transfers">
        {hasBill && breakdown.transfers.length === 0 && <p className="hint">Quits na lahat. Walang singilan.</p>}
        {!hasBill && <p className="hint">Lagyan ng items para makita kung sino magbabayad kanino.</p>}
        {breakdown.transfers.map((transfer) => (
          <div className="transfer" key={`${transfer.fromPersonId}-${transfer.toPersonId}`}>
            <span>
              {nameById.get(transfer.fromPersonId)}
              <span className="transfer-arrow">→</span>
              {nameById.get(transfer.toPersonId)}
            </span>
            <span className="money">{formatPeso(transfer.amount)}</span>
          </div>
        ))}
      </div>
      <p className="nudge">{nudge}</p>

      <div className="singilan-actions">
        <button className="btn btn-green" type="button" onClick={handleCopy}>
          {totalToCollect > 0 ? `Singilin ${formatPeso(totalToCollect)}` : "Singilin"}
        </button>
        <button className="btn btn-gold" type="button" onClick={handleMakePhoto} disabled={isMakingPhoto}>
          {isMakingPhoto ? "Ginagawa…" : "Gawing photo"}
        </button>
        <button className="btn btn-outline" type="button" onClick={() => dispatch({ type: "clearReceipt" })}>Bagong hatian</button>
      </div>
      <p className="toast" role="status" aria-live="polite">{toast}</p>

      <PhotoDialog photo={photo} merchant={state.merchant} onClose={() => setPhoto(null)} />
    </section>
  );
}
