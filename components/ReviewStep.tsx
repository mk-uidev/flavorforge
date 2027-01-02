"use client";

import { useEffect, useRef, useState } from "react";
import { waLink } from "@/lib/format";
import { WhatsAppIcon } from "./icons";

export type Draft = { token: string; orderNo: string };

type Props = {
  title: string;
  query: string; // receipt query (see lib/receiptData)
  text: string; // order text; "{ORDER_NO}" is replaced with the saved order number
  missing: string[]; // e.g. ["name", "date"]
  draft: Draft | null; // kept by the sheet so edits reuse the same order number
  setDraft: (d: Draft) => void;
  onBack: () => void;
  onClose: () => void;
};

type Saved = { orderNo: string; token: string; imageUrl: string };

/** Final step: saves the order, shows the exact receipt that was stored, then confirm & send (or go back and edit). */
export default function ReviewStep({ title, query, text, missing, draft, setDraft, onBack, onClose }: Props) {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [state, setState] = useState<"saving" | "ready" | "failed" | "unavailable">("saving");
  const [gone, setGone] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    let live = true;
    setState("saving");
    setSaved(null);
    fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, draftToken: draftRef.current?.token }),
    })
      .then(async (r) => {
        if (r.status === 409) {
          const j = (await r.json()) as { items?: string[] };
          if (live) {
            setGone(j.items ?? []);
            setState("unavailable");
          }
          return null;
        }
        return r.ok ? ((await r.json()) as Saved) : Promise.reject();
      })
      .then((j) => {
        if (!live || !j) return;
        setSaved(j);
        setDraft({ token: j.token, orderNo: j.orderNo });
        setState("ready");
      })
      .catch(() => live && setState("failed"));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, attempt]);

  const [imgOk, setImgOk] = useState(false);
  useEffect(() => setImgOk(false), [saved?.imageUrl]);

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const sendHref = saved
    ? waLink(`${text.replace("{ORDER_NO}", saved.orderNo)}\n\nReceipt: ${origin}/r/${saved.token}`)
    : // Couldn't save: still allow a plain text order so the customer is never stuck
      state === "failed"
      ? waLink(text.split("\n").filter((l) => !l.includes("{ORDER_NO}")).join("\n"))
      : undefined;

  const confirm = () => {
    if (!saved) return;
    // Mark the order as sent; keepalive lets it finish even as WhatsApp opens.
    fetch("/api/orders/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: saved.token }), keepalive: true }).catch(() => {});
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2 id="review-title">{title}</h2>
          <button className="step step--lg" onClick={onClose} aria-label="Close">×</button>
        </div>
        <p className="muted-sm">Check everything below. This is the receipt that will be sent{saved ? ` (order ${saved.orderNo})` : ""}.</p>

        {state === "unavailable" ? (
          <div className="review-img review-img--wait" style={{ flexDirection: "column", gap: 6, textAlign: "center", padding: 16 }}>
            <strong>Sorry, this is no longer available:</strong>
            <span>{gone.join(", ")}</span>
            <span className="muted-sm">Go back and remove it to continue.</span>
          </div>
        ) : state === "failed" ? (
          <div className="review-img review-img--wait">
            Couldn&apos;t save your order.
            <button type="button" className="btn-ghost" style={{ marginLeft: 12, padding: "0 16px" }} onClick={() => setAttempt((a) => a + 1)}>Try again</button>
          </div>
        ) : (
          <>
            {!imgOk && <div className="review-img review-img--wait">Preparing receipt…</div>}
            {saved && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={saved.imageUrl} alt="Order receipt preview" className="review-img" style={imgOk ? undefined : { display: "none" }} onLoad={() => setImgOk(true)} />
            )}
          </>
        )}

        {missing.length > 0 && <p className="review-warn">Missing: {missing.join(", ")}. You can go back and add it.</p>}
        {state === "failed" && <p className="review-warn">You can still send the order as a plain message without a receipt.</p>}

        <a
          href={sendHref}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-btn"
          aria-disabled={!sendHref}
          style={sendHref ? undefined : { opacity: 0.6, pointerEvents: "none" }}
          onClick={confirm}
        >
          <WhatsAppIcon /> {sendHref ? "Confirm & send on WhatsApp" : "Saving order…"}
        </a>
        <button type="button" className="btn-ghost" onClick={onBack}>← Edit order</button>
      </div>
    </div>
  );
}
