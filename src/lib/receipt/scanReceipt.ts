import { parseReceiptText, type ParsedReceipt } from "./parseReceiptText.ts";

/**
 * Reads a receipt photo in the browser with Tesseract.js (free, nothing leaves the device
 * except the one-time download of the OCR language data) and parses it into items.
 * `onProgress` receives 0–1 while recognizing. Returns a `ParsedReceipt`; throws if OCR fails.
 * Used by the receipt capture panel.
 */
export async function scanReceipt(image: Blob, onProgress?: (progress: number) => void): Promise<ParsedReceipt> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", undefined, {
    logger: (message) => {
      if (message.status === "recognizing text") onProgress?.(message.progress);
    },
  });
  try {
    const { data } = await worker.recognize(image);
    return parseReceiptText(data.text);
  } finally {
    await worker.terminate();
  }
}
