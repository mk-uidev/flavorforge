"use client";

import { useEffect, useMemo, useState } from "react";
import { SITE } from "@/lib/config";
import { dayPart, omr, prettyDate, time12 } from "@/lib/format";
import type { ReceiptData } from "@/lib/receipt";
import { sendReceipt, useReceiptBlob } from "@/lib/useReceipt";
import PickupPicker from "./PickupPicker";
import ReviewStep from "./ReviewStep";
import { WhatsAppIcon } from "./icons";

export type EstimateLine = {
  id: string;
  label: string;
  detail: string;
  cost: number;
  qty: number; // packs for snacks, portions otherwise
  pack: boolean;
};

type Props = {
  lines: EstimateLine[];
  guests: number;
  packs: number;
  fry: boolean;
  setFry: (v: boolean) => void;
  onClose: () => void;
};

export default function EstimateSheet({ lines, guests, packs, fry, setFry, onClose }: Props) {
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const subtotal = lines.reduce((a, l) => a + l.cost, 0);
  const fryOn = fry && packs > 0;
  const fryCost = fryOn ? packs * SITE.fryChargePerPack : 0;
  const total = subtotal + fryCost;

  const msg = [
    `Hi Flavor Forge! I would like to place a catering order for ${guests} guests:`,
    "",
    ...lines.map((l) => `• ${l.label}: ${l.pack ? `${l.qty} ${l.qty === 1 ? "pack" : "packs"} (${SITE.packSize} pcs)` : `${l.qty} portions`} = OMR ${omr(l.cost)}`),
  ];
  if (packs > 0) msg.push("", `Frying: ${fryOn ? `Yes, please fry (OMR ${omr(fryCost)})` : "No, frozen please"}`);
  msg.push("", `Total: OMR ${omr(total)}`);
  if (name) msg.push(`Name: ${name}`);
  if (date) msg.push(`Event date: ${prettyDate(date)}`);
  if (time) msg.push(`Event time: ${time12(time)} (${dayPart(time)})`);
  msg.push("", "Please confirm the order.");

  const receipt: ReceiptData = useMemo(
    () => ({
      kind: "catering",
      guests,
      items: lines.map((l) => ({ qty: l.qty, label: l.pack ? `${l.label} (${SITE.packSize} pcs)` : `${l.label} (portions)`, line: l.cost })),
      subtotal,
      fryCost,
      total,
      fryChoice: packs > 0 ? (fryOn ? "fried" : "frozen") : undefined,
      name,
      date: prettyDate(date),
      time,
    }),
    [lines, guests, subtotal, fryCost, total, packs, fryOn, name, date, time],
  );
  const blob = useReceiptBlob(receipt);
  const send = () => sendReceipt(blob, `Catering order from ${name || "a customer"} — Flavor Forge`, msg.join("\n"), "flavor-forge-catering.png");

  if (reviewing) {
    const missing = [!name && "name", !date && "event date", !time && "event time"].filter(Boolean) as string[];
    return <ReviewStep title="Review your order" blob={blob} missing={missing} onBack={() => setReviewing(false)} onSend={send} onClose={onClose} />;
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="est-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2 id="est-title">Your catering order</h2>
          <button className="step step--lg" onClick={onClose} aria-label="Close order">×</button>
        </div>
        <div className="muted-sm">For {guests} guests</div>

        {lines.map((l) => (
          <div key={l.id} className="cart-row">
            <div className="cart-text">
              <div className="cart-name">{l.label}</div>
              <div className="muted-xs">{l.detail}</div>
            </div>
            <span className="nowrap strong accent">OMR {omr(l.cost)}</span>
          </div>
        ))}

        {packs > 0 && (
          <label className="check-row">
            <input type="checkbox" checked={fry} onChange={() => setFry(!fry)} />
            <span>
              Fry the snacks for me <span className="accent">(+{omr(SITE.fryChargePerPack)} × {packs} pack{packs > 1 ? "s" : ""})</span>
            </span>
          </label>
        )}

        <div className="field-group">
          <label htmlFor="ff-ename">Your name</label>
          <input id="ff-ename" className="field" type="text" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <PickupPicker date={date} time={time} onDate={setDate} onTime={setTime} dateLabel="Event date" timeLabel="Event time" />

        <div className="totals">
          <div className="row"><span>Items</span><span className="accent">OMR {omr(subtotal)}</span></div>
          {fryOn && <div className="row"><span>Frying</span><span className="accent">OMR {omr(fryCost)}</span></div>}
          <div className="row row--total"><span>Total</span><span className="accent">OMR {omr(total)}</span></div>
          <div className="row muted-sm"><span>For {guests} guests</span><span className="accent">≈ OMR {omr(Math.round(total / guests))} per guest</span></div>
        </div>

        <button
          type="button"
          className="wa-btn"
          style={{ border: 0, cursor: "pointer", width: "100%" }}
          onClick={() => setReviewing(true)}
        >
          <WhatsAppIcon /> Review order
        </button>
        <p className="fineprint">Orders need 1 day&apos;s notice · Pickup: {SITE.pickup}</p>
      </div>
    </div>
  );
}
