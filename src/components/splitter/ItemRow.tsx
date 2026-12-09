import type { Dispatch } from "react";
import { getAvatarColors, getInitial } from "@/lib/brand";
import { getItemSharerIds } from "@/lib/split/breakdown";
import { formatPeso, parseAmount } from "@/lib/split/money";
import { canRemoveSharer, type SplitAction } from "@/lib/split/splitReducer";
import { getDisplayName } from "@/lib/split/summary";
import type { Person, ReceiptItem } from "@/lib/split/types";

interface ItemRowProps {
  item: ReceiptItem;
  position: number;
  people: Person[];
  dispatch: Dispatch<SplitAction>;
  /** Called when a tap would leave the item with nobody to charge. */
  onLastSharerRefused: () => void;
}

/**
 * One editable receipt line: name, amount, who shares it ("Kasama") and who paid for it ("Bayad").
 * Shows the cost per sharer. Used in the Resibo panel's item list.
 */
export function ItemRow({ item, position, people, dispatch, onLastSharerRefused }: ItemRowProps) {
  const personIds = people.map((person) => person.id);
  const sharerIds = getItemSharerIds(item, personIds);
  const amount = parseAmount(item.amount);
  const costPerSharer = sharerIds.length > 0 ? amount / sharerIds.length : 0;

  /** Toggles a person on this item, or reports why the last sharer can't be removed. */
  function handleSharerToggle(personId: number) {
    if (!canRemoveSharer(item, personIds, personId)) {
      onLastSharerRefused();
      return;
    }
    dispatch({ type: "toggleItemSharer", itemId: item.id, personId });
  }

  return (
    <div className="item-row">
      <input
        className="field-input"
        value={item.name}
        placeholder="Item"
        aria-label={`Item ${position}`}
        onChange={(event) => dispatch({ type: "updateItem", itemId: item.id, field: "name", value: event.target.value })}
      />
      <input
        className="field-input is-money"
        value={item.amount}
        placeholder="0.00"
        inputMode="decimal"
        aria-label={`Presyo ng item ${position}`}
        onChange={(event) => dispatch({ type: "updateItem", itemId: item.id, field: "amount", value: event.target.value })}
      />
      <button className="icon-button" type="button" aria-label={`Tanggalin ang item ${position}`} onClick={() => dispatch({ type: "removeItem", itemId: item.id })}>
        ×
      </button>

      {people.length > 0 && (
        <div className="sharer-chips">
          <span className="chip-label">Kasama</span>
          {people.map((person, index) => {
            const avatarColors = getAvatarColors(index);
            return (
              <button key={person.id} className="sharer-chip" type="button" aria-pressed={sharerIds.includes(person.id)} onClick={() => handleSharerToggle(person.id)}>
                <span className="avatar is-small" style={{ background: avatarColors.fill, color: avatarColors.text }}>{getInitial(person.name)}</span>
                {getDisplayName(person, index)}
              </button>
            );
          })}
        </div>
      )}

      <div className="item-foot">
        {people.length > 0 && (
          <select
            className={`payer-select${item.paidBy !== null ? " is-set" : ""}`}
            value={item.paidBy ?? ""}
            aria-label={`Sino nagbayad ng item ${position}`}
            onChange={(event) =>
              dispatch({ type: "setItemPayer", itemId: item.id, personId: event.target.value ? Number(event.target.value) : null })
            }
          >
            <option value="">Bayad: nag-abono</option>
            {people.map((person, index) => (
              <option key={person.id} value={person.id}>Bayad: {getDisplayName(person, index)}</option>
            ))}
          </select>
        )}
        {amount > 0 && people.length > 0 && (
          <span className="per-sharer">{sharerIds.length > 1 ? `${formatPeso(costPerSharer)} bawat isa` : "Siya lahat"}</span>
        )}
      </div>
    </div>
  );
}
