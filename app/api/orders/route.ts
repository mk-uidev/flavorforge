import { cardReceiptImage, fullReceiptImage } from "@/lib/receiptImage";
import { getMenu } from "@/lib/menuData";
import { parseReceipt } from "@/lib/receiptData";
import { RECEIPT_BUCKET, supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

/**
 * Saves (or updates) a DRAFT order, stores its receipt images and returns the order number.
 * Prices are recomputed from the menu on the server; the client only sends item ids and quantities.
 * Sending `draftToken` again (customer edits and re-reviews) updates the same draft instead of burning a new number.
 */
export async function POST(req: Request) {
  const { query, draftToken } = (await req.json().catch(() => ({}))) as { query?: string; draftToken?: string };
  if (typeof query !== "string" || query.length > 2000) return Response.json({ error: "bad-request" }, { status: 400 });
  // Prices always come from the live menu in the database, never from the browser.
  const menuItems = (await getMenu({ all: true })).flatMap((c) => c.items.map((i) => ({ ...i, active: i.active && c.active })));
  const d = parseReceipt(new URLSearchParams(query), menuItems);
  if (!d) return Response.json({ error: "invalid-receipt" }, { status: 400 });

  // An item can be switched off (sold out) while a customer still has it in their basket.
  const off = d.items.filter((it) => !menuItems.find((m) => m.id === it.id)?.active).map((it) => it.label);
  if (off.length) return Response.json({ error: "unavailable", items: off }, { status: 409 });

  const db = supabaseAdmin();
  const fields = {
    kind: d.kind,
    customer_name: d.name || null,
    guests: d.kind === "catering" && d.guests > 0 ? d.guests : null,
    event_date: d.dateISO || null,
    event_time: d.time || null,
    fry: d.fryChoice === "fried",
    subtotal_baisa: d.subtotal,
    fry_cost_baisa: d.fryCost,
    total_baisa: d.total,
  };

  let row: { id: string; order_no: string; receipt_token: string } | null = null;
  if (typeof draftToken === "string" && /^[a-f0-9]{16}$/.test(draftToken)) {
    const { data } = await db
      .from("orders")
      .update(fields)
      .eq("receipt_token", draftToken)
      .eq("status", "draft")
      .select("id, order_no, receipt_token")
      .maybeSingle();
    row = data;
  }
  if (!row) {
    const { data, error } = await db.from("orders").insert({ ...fields, status: "draft" }).select("id, order_no, receipt_token").single();
    if (error || !data) return Response.json({ error: "save-failed" }, { status: 502 });
    row = data;
  }

  // Replace the line items
  await db.from("order_items").delete().eq("order_id", row.id);
  const { error: itemsError } = await db.from("order_items").insert(
    d.items.map((it) => ({ order_id: row.id, item_id: it.id, name: it.label, qty: it.qty, unit_price_baisa: it.unit, line_baisa: it.line })),
  );
  if (itemsError) return Response.json({ error: "save-failed" }, { status: 502 });

  // Receipt images (they show the order number)
  const withNo = { ...d, orderNo: row.order_no };
  try {
    const [full, card] = await Promise.all([fullReceiptImage(withNo).arrayBuffer(), cardReceiptImage(withNo).arrayBuffer()]);
    const opts = { contentType: "image/png", upsert: true, cacheControl: "60" };
    const bucket = db.storage.from(RECEIPT_BUCKET);
    const [a, b] = await Promise.all([
      bucket.upload(`${row.receipt_token}.png`, Buffer.from(full), opts),
      bucket.upload(`${row.receipt_token}-card.png`, Buffer.from(card), opts),
    ]);
    if (a.error || b.error) throw new Error("upload");
  } catch {
    return Response.json({ error: "upload-failed" }, { status: 502 });
  }

  const imageUrl = `${db.storage.from(RECEIPT_BUCKET).getPublicUrl(`${row.receipt_token}.png`).data.publicUrl}?v=${Date.now()}`;
  return Response.json({ orderNo: row.order_no, token: row.receipt_token, imageUrl });
}
