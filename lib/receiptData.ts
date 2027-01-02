import type { MenuItem } from "./menu";
import { SITE } from "./config";
import { prettyDate } from "./format";

export type ReceiptData = {
  orderNo: string; // assigned by the database, e.g. "FF-0007" ("" until saved)
  kind: "order" | "catering";
  guests: number;
  name: string;
  date: string; // pretty, e.g. "Sun, 3 Jan 2027"
  dateISO: string; // "2027-01-03" or ""
  time: string; // "18:30"
  items: { id: string; qty: number; label: string; unit: number; line: number }[];
  subtotal: number;
  fryCost: number;
  total: number;
  fryChoice?: "fried" | "frozen";
};

export type ReceiptInput = {
  kind: "order" | "catering";
  guests?: number;
  name?: string;
  date?: string; // ISO
  time?: string;
  qty: Record<string, number>; // menu item id → quantity (packs/portions/units)
  fry: boolean;
};

/** Compact query string that fully describes an order. Prices are NOT included: the server re-prices from the menu. */
export function receiptQuery(i: ReceiptInput) {
  const p = new URLSearchParams();
  p.set("k", i.kind === "catering" ? "c" : "o");
  if (i.kind === "catering" && i.guests) p.set("g", String(i.guests));
  if (i.name) p.set("n", i.name.slice(0, 40));
  if (i.date) p.set("d", i.date);
  if (i.time) p.set("t", i.time);
  p.set("i", Object.entries(i.qty).filter(([, q]) => q > 0).map(([id, q]) => `${id}.${q}`).join(","));
  if (i.fry) p.set("f", "1");
  return p.toString();
}

/** Rebuilds a receipt from a query string. Returns null when it has no valid items. */
export function parseReceipt(sp: URLSearchParams, menuItems: MenuItem[]): ReceiptData | null {
  const kind = sp.get("k") === "c" ? "catering" : "order";
  const byId = new Map(menuItems.map((it) => [it.id, it]));
  const items: ReceiptData["items"] = [];
  let packs = 0;
  for (const part of (sp.get("i") ?? "").split(",").slice(0, 60)) {
    const [id, q] = part.split(".");
    const it = byId.get(id);
    const qty = Number(q);
    if (!it || !Number.isInteger(qty) || qty < 1 || qty > 10000) continue;
    if (it.pack) packs += qty;
    const label = it.full + (it.pack ? ` (${it.packSize} pcs)` : kind === "catering" ? " (portions)" : "");
    items.push({ id: it.id, qty, label, unit: it.price, line: qty * it.price });
  }
  if (!items.length) return null;

  const date = sp.get("d") ?? "";
  const time = sp.get("t") ?? "";
  const subtotal = items.reduce((a, x) => a + x.line, 0);
  const fryOn = sp.get("f") === "1" && packs > 0;
  const fryCost = fryOn ? packs * SITE.fryChargePerPack : 0;
  const rawGuests = parseInt(sp.get("g") ?? "0", 10) || 0;
  const guests = kind === "catering" ? Math.max(SITE.minGuests, Math.min(SITE.maxGuests, rawGuests)) : 0;
  const dateISO = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
  return {
    orderNo: "",
    kind,
    guests,
    name: (sp.get("n") ?? "").slice(0, 40),
    date: dateISO ? prettyDate(dateISO) : "",
    dateISO,
    time: /^\d{2}:\d{2}$/.test(time) ? time : "",
    items,
    subtotal,
    fryCost,
    total: subtotal + fryCost,
    fryChoice: packs > 0 ? (fryOn ? "fried" : "frozen") : undefined,
  };
}
