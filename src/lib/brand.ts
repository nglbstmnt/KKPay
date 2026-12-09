/** Brand colours as hex, for places CSS variables can't reach (canvas drawing, inline avatar fills). */
export const brandColors = {
  gabi: "#17142A",
  bayadGreen: "#B8F25C",
  utangPink: "#FF5C8A",
  kuripotGold: "#FFD23F",
  resiboWhite: "#FFF8E7",
  slate: "#5B5668",
  mutedOnDark: "#B5B0C2",
  softSand: "#F3E9CF",
} as const;

/** Path of the Hati twins mark in /public. Used by the logo, favicon and receipt photo. */
export const hatiMarkPath = "/hati-mark.svg";

const avatarFills = [
  brandColors.gabi,
  brandColors.bayadGreen,
  brandColors.utangPink,
  brandColors.kuripotGold,
  brandColors.softSand,
  "#9FD8FF",
];

/**
 * Returns the avatar fill and text colour for the person at `index`, cycling through the palette.
 * Used by person cards, item chips, the share bar and the receipt photo.
 */
export function getAvatarColors(index: number): { fill: string; text: string } {
  const fill = avatarFills[index % avatarFills.length];
  return { fill, text: fill === brandColors.gabi ? brandColors.resiboWhite : brandColors.gabi };
}

/** Returns the uppercase first letter of a name, or "?" when blank. Used for avatars. */
export function getInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}
