"use client";

import { useMemo, useReducer } from "react";
import { computeBreakdown } from "@/lib/split/breakdown";
import { createEmptyState, splitReducer } from "@/lib/split/splitReducer";
import { BarkadaPanel } from "./BarkadaPanel";
import { ReceiptPanel } from "./ReceiptPanel";
import { SingilanPanel } from "./SingilanPanel";

/**
 * The live bill splitter: owns the split state and lays out the Resibo, Barkada and Singilan panels.
 * Used in the landing page hero.
 */
export function Splitter() {
  const [state, dispatch] = useReducer(splitReducer, undefined, createEmptyState);
  const breakdown = useMemo(() => computeBreakdown(state), [state]);
  const panelProps = { state, breakdown, dispatch };
  return (
    <div className="splitter">
      <ReceiptPanel {...panelProps} />
      <div className="splitter-column">
        <BarkadaPanel {...panelProps} />
        <SingilanPanel {...panelProps} />
      </div>
    </div>
  );
}
