"use client";

import { useEffect, useMemo, useState } from "react";
import { ALL_ITEMS } from "@/lib/menu";
import { SITE } from "@/lib/config";
import { dayPart, omr, prettyDate, time12 } from "@/lib/format";
import type { ReceiptData } from "@/lib/receipt";
import { sendReceipt, useReceiptBlob } from "@/lib/useReceipt";
import Stepper from "./Stepper";
import PickupPicker from "./PickupPicker";
import ReviewStep from "./ReviewStep";
import { WhatsAppIcon } from "./icons";
import type { Cart } from "./MenuView";

type Props = { cart: Cart; setQty: (id: string, q: number) => void; onClose: () => void };

export default function OrderSheet({ cart, setQty, onClose }: Props) {
  const [fry, setFry] = useState(false);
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

  const items = ALL_ITEMS.filter((it) => cart[it.id]).map((it) => ({
    ...it,
    qty: cart[it.id],
    line: cart[it.id] * it.price,
    label: it.full + (it.pack ? ` (${SITE.packSize} pcs)` : ""),
  }));
  const subtotal = items.reduce((a, it) => a + it.line, 0);
  const packCount = items.filter((it) => it.pack).reduce((a, it) => a + it.qty, 0);
  const fryOn = fry && packCount > 0;
  const fryCost = fryOn ? packCount * SITE.fryChargePerPack : 0;
  const total = subtotal + fryCost;

  const lines = ["Hi Flavor Forge! I would like to order:", "", ...items.map((it) => `• ${it.qty} × ${it.label} = OMR ${omr(it.line)}`)];
  if (packCount > 0) lines.push("", `Frying: ${fryOn ? `Yes, please fry (OMR ${omr(fryCost)})` : "No, frozen please"}`);
  lines.push("", `Total: OMR ${omr(total)}`);
  if (name) lines.push(`Name: ${name}`);
  if (date) lines.push(`Pickup date: ${prettyDate(date)}`);
  if (time) lines.push(`Pickup time: ${time12(time)} (${dayPart(time)})`);

  const receipt: ReceiptData = useMemo(
    () => ({
      items: items.map((it) => ({ qty: it.qty, label: it.label, line: it.line })),
      subtotal,
      fryCost,
      total,
      fryChoice: packCount > 0 ? (fryOn ? "fried" : "frozen") : undefined,
      name,
      date: prettyDate(date),
      time,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(cart), fryOn, name, date, time],
  );

  const receiptBlob = useReceiptBlob(receipt);
  const sendOrder = () =>
    sendReceipt(receiptBlob, `Order from ${name || "a customer"} — Flavor Forge`, lines.join("\n"), "flavor-forge-order.png");

  if (reviewing) {
    const missing = [!name && "name", !date && "pickup date", !time && "pickup time"].filter(Boolean) as string[];
    return <ReviewStep title="Review your order" blob={receiptBlob} missing={missing} onBack={() => setReviewing(false)} onSend={sendOrder} onClose={onClose} />;
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="order-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2 id="order-title">Your order</h2>
          <button className="step step--lg" onClick={onClose} aria-label="Close order">×</button>
        </div>

        {items.map((it) => (
          <div key={it.id} className="cart-row">
            <div className="cart-text">
              <div className="cart-name">{it.label}</div>
              <div className="accent strong">OMR {omr(it.line)}</div>
            </div>
            <Stepper value={it.qty} onDec={() => setQty(it.id, it.qty - 1)} onInc={() => setQty(it.id, it.qty + 1)} />
          </div>
        ))}

        {packCount > 0 && (
          <label className="check-row">
            <input type="checkbox" checked={fry} onChange={() => setFry((f) => !f)} />
            <span>
              Fry my snacks <span className="accent">(+{omr(SITE.fryChargePerPack)} × {packCount} pack{packCount > 1 ? "s" : ""})</span>
            </span>
          </label>
        )}

        <div className="field-group">
          <label htmlFor="ff-name">Your name</label>
          <input id="ff-name" className="field" type="text" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <PickupPicker date={date} time={time} onDate={setDate} onTime={setTime} />

        <div className="totals">
          <div className="row"><span>Items</span><span className="accent">OMR {omr(subtotal)}</span></div>
          {fryOn && <div className="row"><span>Frying</span><span className="accent">OMR {omr(fryCost)}</span></div>}
          <div className="row row--total"><span>Total</span><span className="accent">OMR {omr(total)}</span></div>
        </div>

        <button type="button" className="wa-btn" onClick={() => setReviewing(true)} style={{ border: 0, cursor: "pointer", width: "100%" }}>
          <WhatsAppIcon /> Review order
        </button>
        <p className="fineprint">Orders need 1 day&apos;s notice · Pickup: {SITE.pickup}</p>
      </div>
    </div>
  );
}
