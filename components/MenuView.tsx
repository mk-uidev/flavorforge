"use client";

import { useMemo, useState } from "react";
import { useMenu } from "./MenuContext";
import { SITE } from "@/lib/config";
import { omr } from "@/lib/format";
import Hero from "./Hero";
import Stepper from "./Stepper";
import OrderSheet from "./OrderSheet";
import { SearchIcon, SnowflakeIcon } from "./icons";

export type Cart = Record<string, number>;

export default function MenuView({ active }: { active: boolean }) {
  const { menu: MENU, allItems: ALL_ITEMS } = useMenu();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [cart, setCart] = useState<Cart>({});
  const [sheetOpen, setSheetOpen] = useState(false);

  const setQty = (id: string, q: number) =>
    setCart((c) => {
      const n = { ...c };
      if (q <= 0) delete n[id];
      else n[id] = q;
      if (Object.keys(n).length === 0) setSheetOpen(false);
      return n;
    });

  const q = query.toLowerCase().trim();
  const sections = useMemo(
    () =>
      MENU.filter((c) => cat === "all" || c.id === cat)
        .map((c) => ({
          ...c,
          items: c.items.filter((it) => !q || it.full.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)),
        }))
        .filter((c) => c.items.length),
    [MENU, cat, q]
  );

  const cartItems = ALL_ITEMS.filter((it) => cart[it.id]);
  const count = cartItems.reduce((a, it) => a + cart[it.id], 0);
  const subtotal = cartItems.reduce((a, it) => a + cart[it.id] * it.price, 0);

  return (
    <>
      <Hero />

      <div className="info-grid">
        <div className="info-card">
          <span className="info-icon"><SnowflakeIcon /></span>
          <span>Snacks come frozen, ready to fry</span>
        </div>
        <div className="info-card">
          <strong className="accent nowrap">+{omr(SITE.fryChargePerPack)}</strong>
          <span>to have a pack fried</span>
        </div>
      </div>

      <div className="sticky-filters">
        <div className="search">
          <label htmlFor="ff-search" className="sr-only">Search the menu</label>
          <span className="search-icon"><SearchIcon /></span>
          <input
            id="ff-search"
            className="field field--search"
            type="search"
            placeholder="Search samosa, biryani, kabab…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="tabs" role="tablist" aria-label="Menu sections">
          {[{ id: "all", name: "All" }, ...MENU].map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={cat === t.id}
              className={`tab${cat === t.id ? " on" : ""}`}
              onClick={() => setCat(t.id)}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <main className={`menu${count > 0 ? " has-bar" : ""}`}>
        {sections.map((sec) => (
          <section key={sec.id} className="menu-section">
            <div className="section-head">
              <h2>{sec.name}</h2>
              {sec.pack && <span>Frozen · {sec.packSize} pcs pack</span>}
            </div>
            {sec.items.map((it) => {
              const qty = cart[it.id] || 0;
              return (
                <div key={it.id} className={`item${qty ? " item--on" : ""}`}>
                  <div className="item-text">
                    <span className="item-name">{it.name}</span>
                    {it.sub && <span className="item-sub">{it.sub}</span>}
                    <span className="item-price">
                      OMR {omr(it.price)}
                      {it.pack && <span className="item-unit"> / {it.packSize} pcs</span>}
                    </span>
                  </div>
                  {qty === 0 ? (
                    <button className="add" onClick={() => setQty(it.id, 1)} aria-label={`Add ${it.full}`}>
                      Add
                    </button>
                  ) : (
                    <Stepper variant="solid" value={qty} onDec={() => setQty(it.id, qty - 1)} onInc={() => setQty(it.id, qty + 1)} />
                  )}
                </div>
              );
            })}
          </section>
        ))}
        {sections.length === 0 && <p className="empty">No dishes match “{query}”.</p>}

        <div className="how">
          <strong>How ordering works</strong>
          <span>1. Add dishes and tap View order.</span>
          <span>2. Send it to us on WhatsApp ({SITE.whatsappDisplay}), at least 1 day before pickup.</span>
          <span>3. Collect from {SITE.pickup}.</span>
        </div>
      </main>

      {active && count > 0 && !sheetOpen && (
        <div className="bottom-bar">
          <button className="bottom-bar-btn" onClick={() => setSheetOpen(true)}>
            <span>{count} {count === 1 ? "item" : "items"} · OMR {omr(subtotal)}</span>
            <strong>View order →</strong>
          </button>
        </div>
      )}

      {active && sheetOpen && count > 0 && (
        <OrderSheet cart={cart} setQty={setQty} onClose={() => setSheetOpen(false)} />
      )}
    </>
  );
}
