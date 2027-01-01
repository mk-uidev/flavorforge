"use client";

import { useState } from "react";
import { ALL_ITEMS, MENU, type MenuItem } from "@/lib/menu";
import { SITE } from "@/lib/config";
import { omr, time12, tomorrowISO, waLink } from "@/lib/format";
import Stepper from "./Stepper";
import { WhatsAppIcon } from "./icons";

// How much each guest gets by default when a dish is ticked.
// Snacks: pieces per guest. Curry / Chinese / Rice: portions per guest.
const DEFAULT_PCS = 2;
const DEFAULT_PORTIONS = 1;
const limits = (pack: boolean) => (pack ? { step: 1, min: 1, max: 10 } : { step: 0.5, min: 0.5, max: 3 });

type Line = { item: MenuItem; per: number; qtyLabel: string; detail: string; cost: number; packs: number };

function calc(item: MenuItem, per: number, guests: number): Line {
  if (item.pack) {
    const pcs = guests * per;
    const packs = Math.ceil(pcs / SITE.packSize);
    return {
      item, per, packs,
      cost: packs * item.price,
      qtyLabel: `${pcs} pcs → ${packs} ${packs === 1 ? "pack" : "packs"}`,
      detail: `${per} pcs × ${guests} guests = ${pcs} pcs → ${packs} ${packs === 1 ? "pack" : "packs"} of ${SITE.packSize}`,
    };
  }
  const portions = Math.ceil(guests * per);
  return {
    item, per, packs: 0,
    cost: portions * item.price,
    qtyLabel: `${portions} portions`,
    detail: `${portions} portions × ${omr(item.price)}`,
  };
}

export default function EstimateView({ active }: { active: boolean }) {
  const [guests, setGuests] = useState(SITE.defaultGuests);
  const [guestsInput, setGuestsInput] = useState(String(SITE.defaultGuests));
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [fry, setFry] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  const setG = (n: number) => {
    const v = Math.max(1, Math.min(SITE.maxGuests, n));
    setGuests(v);
    setGuestsInput(String(v));
  };
  const onGuestsInput = (raw: string) => {
    setGuestsInput(raw);
    const n = parseInt(raw, 10);
    if (n >= 1) setGuests(Math.min(SITE.maxGuests, n));
  };
  const toggle = (it: MenuItem) =>
    setPicked((p) => {
      const n = { ...p };
      if (n[it.id] != null) delete n[it.id];
      else n[it.id] = it.pack ? DEFAULT_PCS : DEFAULT_PORTIONS;
      return n;
    });
  const setPer = (it: MenuItem, v: number) => {
    const { min, max } = limits(it.pack);
    setPicked((p) => ({ ...p, [it.id]: Math.max(min, Math.min(max, v)) }));
  };

  const lines = ALL_ITEMS.filter((it) => picked[it.id] != null).map((it) => calc(it, picked[it.id], guests));
  const packs = lines.reduce((a, l) => a + l.packs, 0);
  const fryOn = fry && packs > 0;
  const total = lines.reduce((a, l) => a + l.cost, 0) + (fryOn ? packs * SITE.fryChargePerPack : 0);

  const msg = [
    `Hi Flavor Forge! Catering enquiry for ${guests} guests${date ? ` on ${date}` : ""}${time ? ` at ${time12(time)}` : ""}:`,
    "",
    ...lines.map((l) => `• ${l.item.full}: ${l.item.pack ? `${l.packs} ${l.packs === 1 ? "pack" : "packs"} (${SITE.packSize} pcs)` : l.qtyLabel} = OMR ${omr(l.cost)}`),
  ];
  if (packs > 0) msg.push("", `Frying: ${fryOn ? "Yes, please fry" : "No, frozen please"}`);
  msg.push("", `Estimated total: OMR ${omr(total)}`, "Please confirm the final quote.");

  return (
    <div className={`estimate${lines.length ? " has-bar" : ""}`}>
      <div className="est-intro">
        <h2>Plan your party food</h2>
        <p>Tell us how many guests and what you&apos;d like. We&apos;ll work out quantities and an estimated price.</p>
      </div>

      <div className="card est-guests">
        <div className="row-between">
          <div className="stack-2">
            <span className="label-strong">Number of guests</span>
            <span className="muted-sm">Type any number, or use + / −</span>
          </div>
          <div className="guest-stepper">
            <button type="button" className="step" onClick={() => setG(guests - 1)} aria-label="Fewer guests">−</button>
            <label htmlFor="ff-guests" className="sr-only">Number of guests</label>
            <input
              id="ff-guests"
              className="guest-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={SITE.maxGuests}
              value={guestsInput}
              onChange={(e) => onGuestsInput(e.target.value)}
              onBlur={() => setGuestsInput(String(guests))}
            />
            <button type="button" className="step" onClick={() => setG(guests + 1)} aria-label="More guests">+</button>
          </div>
        </div>

        <div className="guest-banner" aria-live="polite">
          <span>You&apos;re estimating for</span>
          <span className="nowrap">
            <span className="guest-big">{guests}</span>
            <span className="guest-word"> {guests === 1 ? "guest" : "guests"}</span>
          </span>
        </div>

        <div className="grid-2">
          <div className="field-group">
            <label htmlFor="ff-edate">Event date</label>
            <input id="ff-edate" className="field" type="date" min={tomorrowISO()} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field-group">
            <label htmlFor="ff-etime">Event time</label>
            <input id="ff-etime" className="field" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
      </div>

      {MENU.map((cat) => (
        <section key={cat.id} className="est-section">
          <div className="section-head section-head--sm">
            <h3>{cat.name}</h3>
            <span>{cat.pack ? "pieces per guest" : "portions per guest"}</span>
          </div>
          {cat.items.map((it) => {
            const per = picked[it.id];
            const on = per != null;
            const { step } = limits(it.pack);
            const line = on ? calc(it, per, guests) : null;
            return (
              <div key={it.id} className={`est-item${on ? " est-item--on" : ""}`}>
                <button type="button" className="est-toggle" aria-pressed={on} onClick={() => toggle(it)}>
                  <span className="checkbox" aria-hidden="true">{on ? "✓" : ""}</span>
                  <span className="est-name">{it.full}</span>
                  <span className="accent strong nowrap">{omr(it.price)}{it.pack ? ` / ${SITE.packSize} pcs` : ""}</span>
                </button>
                {on && line && (
                  <div className="est-controls">
                    <Stepper
                      small
                      value={it.pack ? `${per} pcs / guest` : `${per} ${per === 1 ? "portion" : "portions"} / guest`}
                      onDec={() => setPer(it, per - step)}
                      onInc={() => setPer(it, per + step)}
                      decLabel="Less per guest"
                      incLabel="More per guest"
                    />
                    <span className="est-qty">{line.qtyLabel}</span>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ))}

      <div id="est-summary" className="card summary">
        <h3>Your estimate</h3>
        {lines.length === 0 && <p className="muted">Tick the dishes you&apos;d like above to see quantities and price.</p>}
        {lines.map((l) => (
          <div key={l.item.id} className="sum-row">
            <div>
              <div className="sum-name">{l.item.full}</div>
              <div className="muted-xs">{l.detail}</div>
            </div>
            <span className="nowrap strong accent">{omr(l.cost)}</span>
          </div>
        ))}
        {packs > 0 && (
          <label className="check-row">
            <input type="checkbox" checked={fry} onChange={() => setFry((f) => !f)} />
            <span>
              Fry the snacks for me <span className="accent">(+{omr(SITE.fryChargePerPack)} × {packs} packs)</span>
            </span>
          </label>
        )}
        {lines.length > 0 && (
          <>
            <div className="totals">
              <div className="row row--total"><span>Estimated total</span><span className="accent">OMR {omr(total)}</span></div>
              <div className="row muted-sm"><span>For {guests} guests</span><span className="accent">≈ OMR {omr(Math.round(total / guests))} per guest</span></div>
            </div>
            <a href={waLink(msg.join("\n"))} target="_blank" rel="noopener noreferrer" className="wa-btn">
              <WhatsAppIcon /> Send enquiry on WhatsApp
            </a>
            <p className="fineprint">This is an estimate. We&apos;ll confirm the final quote on WhatsApp.</p>
          </>
        )}
      </div>

      {active && lines.length > 0 && (
        <div className="bottom-bar">
          <a href="#est-summary" className="bottom-bar-btn">
            <span>{guests} guests · OMR {omr(total)}</span>
            <strong>See estimate ↓</strong>
          </a>
        </div>
      )}
    </div>
  );
}
