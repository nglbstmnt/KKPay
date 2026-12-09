"use client";

import { useEffect, useEffectEvent, useState, type DragEvent } from "react";
import type { ParsedReceipt } from "@/lib/receipt/parseReceiptText";
import { scanReceipt } from "@/lib/receipt/scanReceipt";

type ScanStatus =
  | { kind: "idle" }
  | { kind: "scanning"; progress: number }
  | { kind: "done"; itemCount: number }
  | { kind: "error"; message: string };

interface ReceiptCaptureProps {
  onScanned: (receipt: ParsedReceipt) => void;
  onLoadDemo: () => void;
}

/** Returns the first image in a list of files, if any. Used by the file inputs, drop and paste handlers. */
function findImage(files: Iterable<File> | null | undefined): File | undefined {
  return files ? [...files].find((file) => file.type.startsWith("image/")) : undefined;
}

/**
 * Receipt input: scan with the camera, upload, drag and drop, or paste a photo; then read it with OCR.
 * Calls `onScanned` with the parsed receipt, or `onLoadDemo` for the sample. Used at the top of the Resibo panel.
 */
export function ReceiptCapture({ onScanned, onLoadDemo }: ReceiptCaptureProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<ScanStatus>({ kind: "idle" });
  const [isDragOver, setIsDragOver] = useState(false);

  /** Shows the photo, runs OCR and reports the result through `onScanned` and the status line. */
  async function readReceipt(image: File) {
    setPreviewUrl(URL.createObjectURL(image));
    setStatus({ kind: "scanning", progress: 0 });
    try {
      const receipt = await scanReceipt(image, (progress) => setStatus({ kind: "scanning", progress }));
      if (receipt.items.length === 0) {
        setStatus({ kind: "error", message: "Walang nabasang items. Subukan ang mas malinaw na photo, o i-type na lang." });
        return;
      }
      onScanned(receipt);
      setStatus({ kind: "done", itemCount: receipt.items.length });
    } catch (error) {
      console.error("Receipt scan failed", error);
      setStatus({ kind: "error", message: "Hindi mabasa ang resibo. Check ang internet (unang scan lang) o i-type na lang ang items." });
    }
  }

  /** Reads a pasted image anywhere on the page; an effect event so the listener always sees the latest props. */
  const handlePaste = useEffectEvent((event: ClipboardEvent) => {
    const image = findImage(event.clipboardData?.files);
    if (!image) return;
    event.preventDefault();
    void readReceipt(image);
  });

  useEffect(() => {
    const listener = (event: ClipboardEvent) => handlePaste(event);
    document.addEventListener("paste", listener);
    return () => document.removeEventListener("paste", listener);
  }, []);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  /** Reads the image picked in a file input, then clears the input so the same file can be picked again. */
  function handleFileChange(input: HTMLInputElement) {
    const image = findImage(input.files);
    if (image) void readReceipt(image);
    input.value = "";
  }

  /** Reads a dropped image and resets the drop highlight. */
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragOver(false);
    const image = findImage(event.dataTransfer.files);
    if (image) void readReceipt(image);
  }

  return (
    <div
      className={`dropzone${isDragOver ? " is-over" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      <div className="capture-buttons">
        <label className="btn btn-green" htmlFor="receipt-camera">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="12" cy="13" r="3.5" stroke="currentColor" strokeWidth="2" />
          </svg>
          Scan resibo
        </label>
        <label className="btn btn-solid" htmlFor="receipt-upload">Upload photo</label>
        <button className="btn btn-outline" type="button" onClick={onLoadDemo}>Sample resibo</button>
      </div>
      <input id="receipt-camera" type="file" accept="image/*" capture="environment" hidden onChange={(event) => handleFileChange(event.currentTarget)} />
      <input id="receipt-upload" type="file" accept="image/*" hidden onChange={(event) => handleFileChange(event.currentTarget)} />
      <p className="hint" style={{ textAlign: "center" }}>O i-paste (Ctrl+V) o i-drag dito ang photo ng resibo.</p>

      {previewUrl && (
        <div className="capture-preview">
          <img src={previewUrl} alt="Photo ng resibo" />
          <div role="status" aria-live="polite">
            {status.kind === "scanning" && (
              <>
                <div className="scan-status">Binabasa ang resibo… {Math.round(status.progress * 100)}%</div>
                <div className="progress"><span style={{ width: `${Math.round(status.progress * 100)}%` }} /></div>
              </>
            )}
            {status.kind === "done" && (
              <>
                <div className="scan-status">Nabasa ang {status.itemCount} items.</div>
                <p className="hint">I-check ang presyo. Edit lang kung may mali.</p>
              </>
            )}
            {status.kind === "error" && <p className="hint">{status.message}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
