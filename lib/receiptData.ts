import { ALL_ITEMS } from "./menu";
import { SITE } from "./config";
import { prettyDate } from "./format";

export type ReceiptData = {
  orderNo: string; // e.g. "FF-7KQ2M" ("" when missing)
  kind: "order" | "catering";
  guests: number;
  name: string;
  date: string; // pretty, e.g. "Sun, 3 Jan 2027"
  time: string; // "18:30"
  items: { qty: number; label: string; line: number }[];
  subtotal: number;
  fryCost: number;
  total: number;
  fryChoice?: "fried" | "frozen";
};

// Unambiguous characters only (no 0/O, 1/I/L) so it is easy to read out or type.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const ORDER_NO = /^FF-[2-9A-HJKMNP-Z]{5}$/;

/** New human-friendly order number, e.g. "FF-7KQ2M" (client or server). */
export function makeOrderNo() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return `FF-${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}

export type ReceiptInput = {
  orderNo?: string;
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
  if (i.orderNo) p.set("o", i.orderNo);
  if (i.kind === "catering" && i.guests) p.set("g", String(i.guests));
  if (i.name) p.set("n", i.name.slice(0, 40));
  if (i.date) p.set("d", i.date);
  if (i.time) p.set("t", i.time);
  p.set("i", Object.entries(i.qty).filter(([, q]) => q > 0).map(([id, q]) => `${id}.${q}`).join(","));
  if (i.fry) p.set("f", "1");
  return p.toString();
}

/** Rebuilds a receipt from a query string. Returns null when it has no valid items. */
export function parseReceipt(sp: URLSearchParams): ReceiptData | null {
  const kind = sp.get("k") === "c" ? "catering" : "order";
  const byId = new Map(ALL_ITEMS.map((it) => [it.id, it]));
  const items: ReceiptData["items"] = [];
  let packs = 0;
  for (const part of (sp.get("i") ?? "").split(",").slice(0, 60)) {
    const [id, q] = part.split(".");
    const it = byId.get(id);
    const qty = Number(q);
    if (!it || !Number.isInteger(qty) || qty < 1 || qty > 10000) continue;
    if (it.pack) packs += qty;
    const label = it.full + (it.pack ? ` (${SITE.packSize} pcs)` : kind === "catering" ? " (portions)" : "");
    items.push({ qty, label, line: qty * it.price });
  }
  if (!items.length) return null;

  const date = sp.get("d") ?? "";
  const time = sp.get("t") ?? "";
  const subtotal = items.reduce((a, x) => a + x.line, 0);
  const fryOn = sp.get("f") === "1" && packs > 0;
  const fryCost = fryOn ? packs * SITE.fryChargePerPack : 0;
  const guests = Math.max(0, Math.min(SITE.maxGuests, parseInt(sp.get("g") ?? "0", 10) || 0));
  const orderNo = sp.get("o") ?? "";
  return {
    orderNo: ORDER_NO.test(orderNo) ? orderNo : "",
    kind,
    guests,
    name: (sp.get("n") ?? "").slice(0, 40),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? prettyDate(date) : "",
    time: /^\d{2}:\d{2}$/.test(time) ? time : "",
    items,
    subtotal,
    fryCost,
    total: subtotal + fryCost,
    fryChoice: packs > 0 ? (fryOn ? "fried" : "frozen") : undefined,
  };
}
