"use client";

import { useState } from "react";
import type { MenuItem } from "@/lib/menu";
import { useMenu } from "./MenuContext";
import { SITE } from "@/lib/config";
import { omr } from "@/lib/format";
import Stepper from "./Stepper";
import EstimateSheet, { type EstimateLine } from "./EstimateSheet";

// How much each guest gets by default when a dish is ticked.
// Snacks: pieces per guest. Curry / Chinese / Rice: portions per guest.
const DEFAULT_PCS = 2;
const DEFAULT_PORTIONS = 1;
const limits = (pack: boolean) => (pack ? { step: 1, min: 1, max: 10 } : { step: 0.5, min: 0.5, max: 3 });

type Line = { item: MenuItem; per: number; qtyLabel: string; detail: string; cost: number; packs: number };

function calc(item: MenuItem, per: number, guests: number): Line {
  if (item.pack) {
    const pcs = guests * per;
    const packs = Math.ceil(pcs / item.packSize);
    return {
      item, per, packs,
      cost: packs * item.price,
      qtyLabel: `${pcs} pcs → ${packs} ${packs === 1 ? "pack" : "packs"}`,
      detail: `${per} pcs × ${guests} guests = ${pcs} pcs → ${packs} ${packs === 1 ? "pack" : "packs"} of ${item.packSize}`,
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
  const { menu: MENU, allItems: ALL_ITEMS } = useMenu();
  const [guests, setGuests] = useState(SITE.defaultGuests);
  const [guestsInput, setGuestsInput] = useState(String(SITE.defaultGuests));
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [fry, setFry] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const setG = (n: number) => {
    const v = Math.max(SITE.minGuests, Math.min(SITE.maxGuests, n));
    setGuests(v);
    setGuestsInput(String(v));
  };
  const onGuestsInput = (raw: string) => {
    setGuestsInput(raw);
    const n = parseInt(raw, 10);
    if (n >= 1) setGuests(Math.max(SITE.minGuests, Math.min(SITE.maxGuests, n)));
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

  const sheetLines: EstimateLine[] = lines.map((l) => ({
    id: l.item.id,
    label: l.item.full,
    detail: l.detail,
    cost: l.cost,
    qty: l.item.pack ? l.packs : Math.ceil(guests * l.per),
    pack: l.item.pack,
    packSize: l.item.packSize,
  }));

  return (
    <div className={`estimate${lines.length ? " has-bar" : ""}`}>
      <div className="est-intro">
        <h2>Plan your party food</h2>
        <p>Tell us how many guests and what you&apos;d like. We&apos;ll work out quantities and the price, then you can send the order on WhatsApp.</p>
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
              min={SITE.minGuests}
              max={SITE.maxGuests}
              value={guestsInput}
              onChange={(e) => onGuestsInput(e.target.value)}
              onBlur={() => setGuestsInput(String(guests))}
            />
            <button type="button" className="step" onClick={() => setG(guests + 1)} aria-label="More guests">+</button>
          </div>
        </div>

        <div className="guest-banner" aria-live="polite">
          <span>You&apos;re ordering for</span>
          <span className="nowrap">
            <span className="guest-big">{guests}</span>
            <span className="guest-word"> {guests === 1 ? "guest" : "guests"}</span>
          </span>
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
                  <span className="accent strong nowrap">{omr(it.price)}{it.pack ? ` / ${it.packSize} pcs` : ""}</span>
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

      {active && lines.length > 0 && !sheetOpen && (
        <div className="bottom-bar">
          <button className="bottom-bar-btn" onClick={() => setSheetOpen(true)}>
            <span>{guests} guests · OMR {omr(total)}</span>
            <strong>View order →</strong>
          </button>
        </div>
      )}

      {sheetOpen && lines.length > 0 && (
        <EstimateSheet lines={sheetLines} guests={guests} packs={packs} fry={fry} setFry={setFry} onClose={() => setSheetOpen(false)} />
      )}
    </div>
  );
}
