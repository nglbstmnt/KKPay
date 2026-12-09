"use client";

import { useEffect, useMemo, useReducer, useRef } from "react";
import { computeBreakdown } from "@/lib/split/breakdown";
import { createDemoState, splitReducer } from "@/lib/split/splitReducer";
import { BarkadaPanel } from "./BarkadaPanel";
import { ReceiptPanel } from "./ReceiptPanel";
import { SingilanPanel } from "./SingilanPanel";

const savedPeopleKey = "kkpay-people";

/**
 * Reads barkada names saved on an earlier visit. Returns them, or null when nothing valid is saved.
 * Storage can be unavailable (private mode, blocked cookies); that only means names aren't remembered.
 */
function readSavedNames(): string[] | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(savedPeopleKey) ?? "null");
    const isNameList = Array.isArray(saved) && saved.length > 0 && saved.every((name) => typeof name === "string");
    return isNameList ? saved : null;
  } catch {
    return null;
  }
}

/** Saves barkada names for the next visit; a storage failure only means they aren't remembered. */
function saveNames(names: string[]): void {
  try {
    localStorage.setItem(savedPeopleKey, JSON.stringify(names));
  } catch {
    // Storage unavailable: remembering names is a convenience, so the splitter keeps working without it.
  }
}

/**
 * The live bill splitter: owns the split state and lays out the Resibo, Barkada and Singilan panels.
 * Used in the landing page hero.
 */
export function Splitter() {
  const [state, dispatch] = useReducer(splitReducer, undefined, createDemoState);
  const breakdown = useMemo(() => computeBreakdown(state), [state]);
  const hasSkippedFirstSave = useRef(false);

  useEffect(() => {
    const savedNames = readSavedNames();
    if (savedNames) dispatch({ type: "restorePeopleNames", names: savedNames });
  }, []);

  useEffect(() => {
    if (!hasSkippedFirstSave.current) {
      hasSkippedFirstSave.current = true;
      return;
    }
    saveNames(state.people.map((person) => person.name));
  }, [state.people]);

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
