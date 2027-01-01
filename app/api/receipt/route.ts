import { createHash } from "node:crypto";
import { put } from "@vercel/blob";
import { cardReceiptImage, fullReceiptImage } from "@/lib/receiptImage";
import { parseReceipt } from "@/lib/receiptData";
import { blobConfigured } from "@/lib/blobConfigured";

export const runtime = "nodejs";

/** Saves the receipt images for an order and returns a short id. Same order → same id (no duplicates). */
export async function POST(req: Request) {
  if (!blobConfigured()) return Response.json({ error: "storage-not-configured" }, { status: 503 });

  const { query } = (await req.json().catch(() => ({}))) as { query?: string };
  if (typeof query !== "string" || query.length > 2000) return Response.json({ error: "bad-request" }, { status: 400 });
  const d = parseReceipt(new URLSearchParams(query));
  if (!d) return Response.json({ error: "invalid-receipt" }, { status: 400 });

  // Canonical form so the id only depends on the receipt's content
  const hash = createHash("sha256").update(JSON.stringify(d)).digest("hex");
  // With an order number the id is readable ("ff-7kq2m-3fa9c"); the hash part stops anyone overwriting another order's receipt.
  const id = d.orderNo ? `${d.orderNo.toLowerCase()}-${hash.slice(0, 5)}` : hash.slice(0, 10);
  const opts = { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "image/png" } as const;
  try {
    const [full, card] = await Promise.all([fullReceiptImage(d).arrayBuffer(), cardReceiptImage(d).arrayBuffer()]);
    await Promise.all([put(`receipts/${id}.png`, Buffer.from(full), opts), put(`receipts/${id}-card.png`, Buffer.from(card), opts)]);
  } catch {
    return Response.json({ error: "upload-failed" }, { status: 502 });
  }
  return Response.json({ id });
}
