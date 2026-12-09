import type { Dispatch } from "react";
import { getAvatarColors, getInitial } from "@/lib/brand";
import { formatPercent, formatPeso } from "@/lib/split/money";
import type { SplitAction } from "@/lib/split/splitReducer";
import type { Person, SplitMode } from "@/lib/split/types";

interface PersonCardProps {
  person: Person;
  index: number;
  mode: SplitMode;
  percent: number;
  share: number;
  netBalance: number;
  isPayer: boolean;
  /** True when there are several main payers, so each can type what they paid. */
  showsPaidField: boolean;
  paidText: string;
  paidPlaceholder: number;
  canRemove: boolean;
  dispatch: Dispatch<SplitAction>;
  /** Called when un-marking would leave nobody as the main payer. */
  onLastPayerRefused: () => void;
}

/** Returns the balance label and pill style: money back, owing, or quits. Used by `PersonCard`. */
function describeBalance(netBalance: number): { label: string; className: string } {
  if (netBalance > 0.004) return { label: `Babalikan ${formatPeso(netBalance)}`, className: "is-owed" };
  if (netBalance < -0.004) return { label: `Utang ${formatPeso(-netBalance)}`, className: "is-owing" };
  return { label: "Quits", className: "is-owed" };
}

/**
 * One barkada member: editable name, payer toggle, share and balance, plus the percent slider
 * in custom mode and the paid amount when there are several payers. Used in the Barkada panel.
 */
export function PersonCard(props: PersonCardProps) {
  const { person, index, mode, percent, share, netBalance, isPayer, showsPaidField, paidText, paidPlaceholder, canRemove, dispatch, onLastPayerRefused } = props;
  const avatarColors = getAvatarColors(index);
  const balance = describeBalance(netBalance);
  const nameLabel = person.name || "siya";

  return (
    <div className="person-card">
      <span className="avatar" style={{ background: avatarColors.fill, color: avatarColors.text }}>{getInitial(person.name)}</span>
      <div className="person-info">
        <input
          value={person.name}
          placeholder="Pangalan"
          aria-label={`Pangalan ng tao ${index + 1}`}
          onChange={(event) => dispatch({ type: "renamePerson", personId: person.id, name: event.target.value })}
        />
        <span className="person-actions">
          <span className="person-percent">{formatPercent(percent)}</span>
          <button
            className="link-button"
            type="button"
            aria-pressed={isPayer}
            onClick={() => (isPayer && !showsPaidField ? onLastPayerRefused() : dispatch({ type: "togglePayer", personId: person.id }))}
          >
            {isPayer ? "✓ Nag-abono" : "Nag-abono rin?"}
          </button>
          {canRemove && (
            <button className="link-button" type="button" aria-label={`Tanggalin si ${nameLabel}`} onClick={() => dispatch({ type: "removePerson", personId: person.id })}>
              Tanggalin
            </button>
          )}
        </span>
      </div>
      <div className="person-owes">
        <span className="money">{formatPeso(share)}</span>
        <span className={`balance-pill ${balance.className}`}>{balance.label}</span>
      </div>

      {mode === "custom" && (
        <div className="percent-controls">
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={percent}
            aria-label={`Porsyento ni ${nameLabel}`}
            onChange={(event) => dispatch({ type: "setPersonPercent", personId: person.id, percent: Number(event.target.value) })}
          />
          <span className="percent-field">
            <input
              inputMode="decimal"
              value={Math.round(percent * 10) / 10}
              aria-label={`Porsyento ni ${nameLabel}, number`}
              onChange={(event) => dispatch({ type: "setPersonPercent", personId: person.id, percent: Number(event.target.value) || 0 })}
            />
          </span>
        </div>
      )}

      {isPayer && showsPaidField && (
        <label className="paid-field">
          Inabono ni {nameLabel} sa natitira
          <input
            inputMode="decimal"
            value={paidText}
            placeholder={paidPlaceholder.toFixed(2)}
            aria-label={`Inabono ni ${nameLabel}`}
            onChange={(event) => dispatch({ type: "setPaidOverride", personId: person.id, value: event.target.value })}
          />
        </label>
      )}
    </div>
  );
}
