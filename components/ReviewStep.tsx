"use client";

import { useEffect, useState } from "react";
import { waLink } from "@/lib/format";
import { WhatsAppIcon } from "./icons";

type Props = {
  title: string;
  query: string; // receipt query (see lib/receiptData)
  text: string; // order text for the chat; the receipt link is appended
  missing: string[]; // e.g. ["name", "date"]
  onBack: () => void;
  onClose: () => void;
};

/** Final step: shows the exact receipt, then confirm & send (or go back and edit). */
export default function ReviewStep({ title, query, text, missing, onBack, onClose }: Props) {
  const imageSrc = `/r/image?v=full&${query}`;
  const [link, setLink] = useState<string | null>(null);

  // Save the receipt (short link). If storage isn't available, fall back to the long link so sending always works.
  useEffect(() => {
    let live = true;
    setLink(null);
    const origin = window.location.origin;
    fetch("/api/receipt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j: { id: string }) => live && setLink(`${origin}/r/${j.id}`))
      .catch(() => live && setLink(`${origin}/r?${query}`));
    return () => {
      live = false;
    };
  }, [query]);
  const sendHref = link ? waLink(`${text}\n\nReceipt: ${link}`) : undefined;

  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  useEffect(() => setState("loading"), [imageSrc]);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2 id="review-title">{title}</h2>
          <button className="step step--lg" onClick={onClose} aria-label="Close">×</button>
        </div>
        <p className="muted-sm">Check everything below. This is the receipt your order link will show.</p>

        {state !== "ok" && <div className="review-img review-img--wait">{state === "error" ? "Couldn't load the receipt preview. You can still send the order." : "Preparing receipt…"}</div>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt="Order receipt preview"
          className="review-img"
          style={state === "ok" ? undefined : { display: "none" }}
          onLoad={() => setState("ok")}
          onError={() => setState("error")}
        />

        {missing.length > 0 && <p className="review-warn">Missing: {missing.join(", ")}. You can go back and add it.</p>}

        <a
          href={sendHref}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-btn"
          aria-disabled={!sendHref}
          style={sendHref ? undefined : { opacity: 0.6, pointerEvents: "none" }}
        >
          <WhatsAppIcon /> {sendHref ? "Confirm & send on WhatsApp" : "Preparing link…"}
        </a>
        <button type="button" className="btn-ghost" onClick={onBack}>← Edit order</button>
      </div>
    </div>
  );
}
