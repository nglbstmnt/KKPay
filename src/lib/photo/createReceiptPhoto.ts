import { brandColors, getAvatarColors, getInitial, hatiMarkPath } from "../brand.ts";
import { getItemSharerIds } from "../split/breakdown.ts";
import { formatPercent, formatPeso, parseAmount } from "../split/money.ts";
import { getDisplayName } from "../split/summary.ts";
import type { Breakdown, SplitState } from "../split/types.ts";

const photoWidth = 540;
const padding = 28;
const pixelRatio = 2;

/** Font stacks resolved from the CSS variables that next/font sets on <html>. */
interface PhotoFonts {
  display: string;
  body: string;
  mono: string;
}

/** Reads the real (hashed) font family names next/font assigned, so canvas text uses the brand fonts. */
function readFonts(): PhotoFonts {
  const rootStyle = getComputedStyle(document.documentElement);
  const read = (variable: string, fallback: string) => rootStyle.getPropertyValue(variable).trim() || fallback;
  return {
    display: read("--font-display", "sans-serif"),
    body: read("--font-body", "system-ui, sans-serif"),
    mono: read("--font-mono", "ui-monospace, monospace"),
  };
}

/** Loads the Hati twins mark as an image. Resolves null if it can't load, so the photo still renders. */
function loadMark(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = hatiMarkPath;
  });
}

/** Traces a rounded rectangle path. Used for pills, rows and the "Pay" sticker. */
function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

/** Shortens text with an ellipsis until it fits `maxWidth` in the current font. Used for names and item labels. */
function fitText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text;
  let shortened = text;
  while (shortened.length > 1 && context.measureText(`${shortened}…`).width > maxWidth) shortened = shortened.slice(0, -1);
  return `${shortened}…`;
}

/**
 * Draws the receipt-style breakdown onto `context` and returns the height it used,
 * so the caller can size the canvas with a measuring pass first. Used by `createReceiptPhoto`.
 */
function drawPhoto(
  context: CanvasRenderingContext2D,
  state: SplitState,
  breakdown: Breakdown,
  fonts: PhotoFonts,
  mark: HTMLImageElement | null,
  canvasHeight: number,
): number {
  const personIds = state.people.map((person) => person.id);
  const nameById = new Map(state.people.map((person, index) => [person.id, getDisplayName(person, index)]));
  const contentWidth = photoWidth - padding * 2;
  const right = photoWidth - padding;

  const font = {
    display: (size: number) => `800 ${size}px ${fonts.display}`,
    body: (weight: number, size: number) => `${weight} ${size}px ${fonts.body}`,
    mono: (size: number) => `700 ${size}px ${fonts.mono}`,
  };
  const drawText = (text: string, x: number, y: number, fontSpec: string, color: string, align: CanvasTextAlign = "left") => {
    context.font = fontSpec;
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(text, x, y);
  };
  const drawDashedLine = (y: number) => {
    context.save();
    context.setLineDash([4, 5]);
    context.strokeStyle = "#DCCFAE";
    context.beginPath();
    context.moveTo(padding, y);
    context.lineTo(right, y);
    context.stroke();
    context.restore();
  };
  const drawPill = (text: string, rightEdge: number, baseline: number, fill: string, fontSpec: string) => {
    context.font = fontSpec;
    const pillWidth = context.measureText(text).width + 16;
    context.fillStyle = fill;
    roundedRect(context, rightEdge - pillWidth, baseline - 15, pillWidth, 22, 11);
    context.fill();
    drawText(text, rightEdge - 8, baseline, fontSpec, brandColors.gabi, "right");
  };

  // Background and dark header with a torn-receipt edge.
  context.fillStyle = brandColors.resiboWhite;
  context.fillRect(0, 0, photoWidth, canvasHeight);
  context.fillStyle = brandColors.gabi;
  context.fillRect(0, 0, photoWidth, 184);
  for (let x = 0; x < photoWidth; x += 16) {
    context.beginPath();
    context.moveTo(x, 184);
    context.lineTo(x + 8, 194);
    context.lineTo(x + 16, 184);
    context.fill();
  }

  // Logo lockup, date, merchant and total.
  if (mark) context.drawImage(mark, padding, 22, 44, 44);
  drawText("KK", padding + 52, 58, font.display(30), brandColors.resiboWhite);
  const stickerX = padding + 52 + context.measureText("KK").width + 40;
  context.save();
  context.translate(stickerX, 46);
  context.rotate((-6 * Math.PI) / 180);
  context.fillStyle = brandColors.bayadGreen;
  roundedRect(context, -34, -17, 68, 34, 17);
  context.fill();
  drawText("Pay", 0, 9, font.display(24), brandColors.gabi, "center");
  context.restore();
  const today = new Date().toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
  drawText(today, right, 50, font.body(500, 13), brandColors.mutedOnDark, "right");
  context.font = font.display(22);
  drawText(fitText(context, state.merchant || "Hatian", contentWidth), padding, 100, font.display(22), brandColors.resiboWhite);
  drawText("Kabuuan", padding, 128, font.body(500, 13), brandColors.mutedOnDark);
  drawText(formatPeso(breakdown.grandTotal), padding, 164, font.mono(34), brandColors.resiboWhite);

  // Items with who shared and who paid.
  let y = 226;
  drawText("Items", padding, y, font.body(700, 15), brandColors.gabi);
  y += 28;
  for (const item of state.items) {
    const amount = parseAmount(item.amount);
    if (!amount) continue;
    context.font = font.body(500, 15);
    drawText(fitText(context, item.name || "Item", contentWidth - 130), padding, y, font.body(500, 15), brandColors.gabi);
    drawText(formatPeso(amount), right, y, font.mono(15), brandColors.gabi, "right");
    y += 19;

    const sharerIds = getItemSharerIds(item, personIds);
    const sharedByText = sharerIds.length === personIds.length ? "Lahat" : sharerIds.map((personId) => nameById.get(personId)).join(", ");
    const details = [
      state.mode === "byItem" ? `Kasama: ${sharedByText}` : "",
      item.paidBy !== null && nameById.has(item.paidBy) ? `Bayad: ${nameById.get(item.paidBy)}` : "",
    ].filter(Boolean).join(" · ");
    context.font = font.body(400, 12);
    drawText(fitText(context, details, contentWidth), padding, y, font.body(400, 12), brandColors.slate);
    y += 12;
    drawDashedLine(y);
    y += 24;
  }

  // Totals.
  const totalRows: [string, number][] = [
    ["Items", breakdown.itemsTotal],
    ["Service charge, VAT", breakdown.extraCharges],
    [`Tip (${parseAmount(state.tipPercent)}%)`, breakdown.tipAmount],
  ];
  for (const [label, value] of totalRows) {
    drawText(label, padding, y, font.body(400, 14), brandColors.slate);
    drawText(formatPeso(value), right, y, font.mono(14), brandColors.slate, "right");
    y += 22;
  }
  drawText("Total", padding, y + 4, font.body(700, 16), brandColors.gabi);
  drawText(formatPeso(breakdown.grandTotal), right, y + 4, font.mono(18), brandColors.gabi, "right");
  y += 44;

  // Each person's share and balance.
  drawText("Hatian", padding, y, font.body(700, 15), brandColors.gabi);
  y += 30;
  state.people.forEach((person, index) => {
    const avatarColors = getAvatarColors(index);
    context.fillStyle = avatarColors.fill;
    context.beginPath();
    context.arc(padding + 16, y - 4, 16, 0, Math.PI * 2);
    context.fill();
    drawText(getInitial(person.name), padding + 16, y + 1, font.body(700, 14), avatarColors.text, "center");

    context.font = font.body(600, 15);
    drawText(fitText(context, getDisplayName(person, index), contentWidth - 190), padding + 42, y - 8, font.body(600, 15), brandColors.gabi);
    const paidAmount = breakdown.paidByPerson.get(person.id) ?? 0;
    const paidNote = paidAmount > 0 ? ` · nag-abono ${formatPeso(paidAmount)}` : "";
    drawText(`${formatPercent(breakdown.percents[index])}${paidNote}`, padding + 42, y + 10, font.body(400, 12), brandColors.slate);
    drawText(formatPeso(breakdown.shares[index]), right, y - 8, font.mono(16), brandColors.gabi, "right");

    const netBalance = breakdown.netBalances[index];
    const balanceLabel = netBalance > 0.004 ? `Babalikan ${formatPeso(netBalance)}` : netBalance < -0.004 ? `Utang ${formatPeso(-netBalance)}` : "Quits";
    drawPill(balanceLabel, right, y + 14, netBalance < -0.004 ? brandColors.utangPink : brandColors.bayadGreen, font.mono(11));
    y += 52;
  });

  // Transfers.
  y += 6;
  drawText("Bayaran", padding, y, font.body(700, 15), brandColors.gabi);
  y += 30;
  if (breakdown.transfers.length === 0) {
    drawText("Quits na lahat. Walang singilan.", padding, y, font.body(400, 14), brandColors.slate);
    y += 30;
  }
  for (const transfer of breakdown.transfers) {
    context.fillStyle = "#FFFFFF";
    roundedRect(context, padding, y - 22, contentWidth, 36, 12);
    context.fill();
    context.font = font.body(600, 15);
    const route = `${nameById.get(transfer.fromPersonId)} → ${nameById.get(transfer.toPersonId)}`;
    drawText(fitText(context, route, contentWidth - 150), padding + 14, y + 1, font.body(600, 15), brandColors.gabi);
    drawPill(formatPeso(transfer.amount), right - 8, y, brandColors.utangPink, font.mono(13));
    y += 44;
  }

  // Footer.
  y += 10;
  drawDashedLine(y);
  y += 40;
  drawText("Walang palibre dito.", photoWidth / 2, y, font.display(24), brandColors.gabi, "center");
  y += 24;
  drawText("Hinati gamit ang KKPay", photoWidth / 2, y, font.body(500, 12), brandColors.slate, "center");
  return y + 36;
}

/**
 * Renders the current hatian as a receipt-style PNG at 2× for sharing in chats.
 * Measures the height in a first pass, then draws for real. Returns the PNG blob.
 * Used by the "Gawing photo" button in the Singilan panel.
 */
export async function createReceiptPhoto(state: SplitState, breakdown: Breakdown): Promise<Blob> {
  const fonts = readFonts();
  await document.fonts.ready;
  const mark = await loadMark();

  const measuringCanvas = document.createElement("canvas");
  const measuringContext = measuringCanvas.getContext("2d");
  if (!measuringContext) throw new Error("Canvas 2D is not available");
  const photoHeight = drawPhoto(measuringContext, state, breakdown, fonts, mark, 0);

  const canvas = document.createElement("canvas");
  canvas.width = photoWidth * pixelRatio;
  canvas.height = Math.ceil(photoHeight * pixelRatio);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available");
  context.scale(pixelRatio, pixelRatio);
  drawPhoto(context, state, breakdown, fonts, mark, photoHeight);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the photo"))), "image/png");
  });
}
