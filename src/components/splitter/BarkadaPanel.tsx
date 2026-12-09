"use client";

import { useState } from "react";
import { getAvatarColors } from "@/lib/brand";
import type { SplitMode } from "@/lib/split/types";
import type { SplitterPanelProps } from "./panelProps";
import { PersonCard } from "./PersonCard";

const modeOptions: { mode: SplitMode; label: string }[] = [
  { mode: "equal", label: "Pantay" },
  { mode: "byItem", label: "By item" },
  { mode: "custom", label: "Custom %" },
];

/**
 * Step 2 · Barkada: split mode, the share bar and one card per person.
 * Used at the top of the splitter's right column.
 */
export function BarkadaPanel({ state, breakdown, dispatch }: SplitterPanelProps) {
  const [payerHint, setPayerHint] = useState<string | null>(null);
  const percentTotal = Math.round(breakdown.percents.reduce((sum, percent) => sum + percent, 0));
  const hasSeveralPayers = state.payerIds.length > 1;
  const hasPeople = state.people.length > 0;

  return (
    <section className="panel" aria-labelledby="barkada-heading">
      <div className="panel-head">
        <h2 id="barkada-heading">Barkada</h2>
        <span className="step">2 sa 3</span>
      </div>

      {hasPeople && (
        <>
          <div className="mode-switch" role="group" aria-label="Paano hatiin">
            {modeOptions.map((option) => (
              <button
                key={option.mode}
                type="button"
                aria-pressed={state.mode === option.mode}
                onClick={() => dispatch({ type: "setMode", mode: option.mode, currentPercents: breakdown.percents })}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="share-bar" aria-hidden="true">
            {state.people.map((person, index) => (
              <span key={person.id} style={{ width: `${breakdown.percents[index]}%`, background: getAvatarColors(index).fill }} />
            ))}
          </div>
          <div className="share-sum">
            <span>{percentTotal}% · sakto</span>
            <span>Laging 100%, para walang tampuhan</span>
          </div>
          {payerHint && <p className="hint" role="status">{payerHint}</p>}
        </>
      )}

      <div className="people">
        {state.people.map((person, index) => (
          <PersonCard
            key={person.id}
            person={person}
            index={index}
            mode={state.mode}
            percent={breakdown.percents[index]}
            share={breakdown.shares[index]}
            netBalance={breakdown.netBalances[index]}
            isPayer={state.payerIds.includes(person.id)}
            showsPaidField={hasSeveralPayers}
            paidText={state.paidOverrides[person.id] ?? ""}
            paidPlaceholder={breakdown.paidByPerson.get(person.id) ?? 0}
            dispatch={(action) => {
              setPayerHint(null);
              dispatch(action);
            }}
            onLastPayerRefused={() => setPayerHint("Kailangan may kahit isang nag-abono.")}
          />
        ))}
      </div>
      <button className="text-button" type="button" onClick={() => dispatch({ type: "addPerson" })}>+ Dagdag tropa</button>
    </section>
  );
}
