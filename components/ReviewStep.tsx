"use client";

import { useEffect, useState } from "react";
import { WhatsAppIcon } from "./icons";

type Props = {
  title: string;
  blob: Blob | null;
  missing: string[]; // e.g. ["name", "date"]
  onBack: () => void;
  onSend: () => void;
  onClose: () => void;
};

/** Final step: shows the exact receipt image, then confirm & send (or go back and edit). */
export default function ReviewStep({ title, blob, missing, onBack, onSend, onClose }: Props) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!blob) return setUrl("");
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2 id="review-title">{title}</h2>
          <button className="step step--lg" onClick={onClose} aria-label="Close">×</button>
        </div>
        <p className="muted-sm">Check everything below. This is exactly what will be sent.</p>

        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Order receipt preview" className="review-img" />
        ) : (
          <div className="review-img review-img--wait">Preparing receipt…</div>
        )}

        {missing.length > 0 && <p className="review-warn">Missing: {missing.join(", ")}. You can go back and add it.</p>}

        <button type="button" className="wa-btn" style={{ border: 0, cursor: "pointer", width: "100%" }} onClick={onSend}>
          <WhatsAppIcon /> Confirm &amp; send on WhatsApp
        </button>
        <button type="button" className="btn-ghost" onClick={onBack}>← Edit order</button>
      </div>
    </div>
  );
}
