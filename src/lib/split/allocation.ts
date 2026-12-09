import type { Person, PersonId } from "./types.ts";

/**
 * Splits a total in centavos by percent using the largest-remainder method,
 * so the parts always add up to the exact total. Returns centavos per percent, in order.
 * Used by `computeBreakdown` to turn percents into shares.
 */
export function allocateCents(totalCents: number, percents: number[]): number[] {
  const percentSum = percents.reduce((sum, percent) => sum + percent, 0);
  if (percents.length === 0 || percentSum <= 0) return percents.map(() => 0);

  const exactParts = percents.map((percent) => (totalCents * percent) / percentSum);
  const flooredParts = exactParts.map(Math.floor);
  let centsLeft = totalCents - flooredParts.reduce((sum, part) => sum + part, 0);

  const byLargestRemainder = exactParts
    .map((part, index) => ({ index, remainder: part - flooredParts[index] }))
    .sort((a, b) => b.remainder - a.remainder);

  for (const { index } of byLargestRemainder) {
    if (centsLeft <= 0) break;
    flooredParts[index] += 1;
    centsLeft -= 1;
  }
  return flooredParts;
}

/** Returns an equal percent for each of `count` people. Used by "equal" mode and when adding people. */
export function equalPercents(count: number): number[] {
  return Array.from({ length: count }, () => (count > 0 ? 100 / count : 0));
}

/**
 * Sets one person's percent and scales everyone else so the total stays 100.
 * Returns a new people array. Used by the custom-percent slider and number input.
 */
export function rebalancePercents(people: Person[], personId: PersonId, percent: number): Person[] {
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const others = people.filter((person) => person.id !== personId);
  if (others.length === 0) return people.map((person) => ({ ...person, percent: 100 }));

  const othersTotal = others.reduce((sum, person) => sum + person.percent, 0);
  const remaining = 100 - clampedPercent;

  return people.map((person) => {
    if (person.id === personId) return { ...person, percent: clampedPercent };
    const percentForOther =
      othersTotal > 0 ? (person.percent * remaining) / othersTotal : remaining / others.length;
    return { ...person, percent: percentForOther };
  });
}
