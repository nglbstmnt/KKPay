"use client";

import { useEffect, useMemo, useRef, useState } from "react";

interface PhotoDialogProps {
  /** The generated receipt photo; the dialog is open while this is set. */
  photo: Blob | null;
  merchant: string;
  onClose: () => void;
}

/** Builds a safe file name like "KKPay Samgyup Night.png" from the merchant. Used for the download link. */
function getPhotoFileName(merchant: string): string {
  const safeName = `KKPay ${merchant || "Hatian"}`.replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 80);
  return `${safeName}.png`;
}

/**
 * Modal preview of the receipt photo with Save (download) and Copy actions.
 * Uses the native <dialog> for focus trapping and Escape. Used by the Singilan panel.
 */
export function PhotoDialog({ photo, merchant, onClose }: PhotoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (photoUrl && !dialog.open) dialog.showModal();
    if (!photoUrl && dialog.open) dialog.close();
  }, [photoUrl]);

  useEffect(() => () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  /** Copies the photo as an image so it can be pasted straight into a chat; reports blocked clipboards. */
  async function handleCopyPhoto() {
    if (!photo) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": photo })]);
      setMessage("Copied ang photo! I-paste na sa GC.");
    } catch {
      setMessage("Hindi ma-copy ang photo sa browser na ito. I-save na lang.");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="photo-dialog"
      aria-labelledby="photo-heading"
      onClose={() => {
        setMessage("");
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
    >
      <div className="panel-head">
        <h2 id="photo-heading">Photo ng hatian</h2>
        <button className="icon-button" type="button" aria-label="Isara" onClick={() => dialogRef.current?.close()}>×</button>
      </div>
      <div className="photo-frame">
        {photoUrl && <img src={photoUrl} alt="Photo ng hatian: items, share ng bawat isa at bayaran" />}
      </div>
      <div className="photo-actions">
        {photoUrl && (
          <a className="btn btn-green" href={photoUrl} download={getPhotoFileName(merchant)} onClick={() => setMessage("Na-save na! I-send na sa GC.")}>
            I-save ang photo
          </a>
        )}
        <button className="btn btn-outline" type="button" onClick={handleCopyPhoto}>Copy photo</button>
      </div>
      <p className="hint" role="status" aria-live="polite">{message || "Pwede ring i-long press o right-click ang photo para i-save."}</p>
    </dialog>
  );
}
