import { cardReceiptImage, fullReceiptImage } from "@/lib/receiptImage";
import { parseReceipt } from "@/lib/receiptData";

export function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const d = parseReceipt(sp);
  if (!d) return new Response("Invalid receipt", { status: 400 });
  return sp.get("v") === "full" ? fullReceiptImage(d) : cardReceiptImage(d);
}
