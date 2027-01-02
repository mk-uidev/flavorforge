import type { Metadata } from "next";
import { SITE } from "@/lib/config";
import { waLink } from "@/lib/format";
import { RECEIPT_BUCKET, supabaseAdmin } from "@/lib/supabaseAdmin";

type Params = Promise<{ token: string }>;

async function find(token: string) {
  if (!/^[a-f0-9]{16}$/.test(token)) return null;
  const db = supabaseAdmin();
  const { data } = await db.from("orders").select("order_no, kind").eq("receipt_token", token).maybeSingle();
  if (!data) return null;
  const url = (name: string) => db.storage.from(RECEIPT_BUCKET).getPublicUrl(name).data.publicUrl;
  return { orderNo: data.order_no as string, kind: data.kind as string, full: url(`${token}.png`), card: url(`${token}-card.png`) };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const found = await find((await params).token);
  const title = found ? `${found.kind === "catering" ? "Catering order" : "Order"} ${found.orderNo}` : "Receipt";
  return {
    title: `${title} — ${SITE.name}`,
    robots: { index: false, follow: false },
    openGraph: { title, siteName: SITE.name, images: found ? [{ url: found.card, width: 1200, height: 630 }] : [] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ReceiptPage({ params }: { params: Params }) {
  const found = await find((await params).token);
  if (!found) return <main className="app" style={{ padding: 24 }}><p className="muted">This receipt link isn&apos;t valid.</p></main>;
  return (
    <main className="app" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={found.full} alt={`Receipt ${found.orderNo}`} style={{ width: "100%", height: "auto", borderRadius: 16 }} />
      <a href={waLink()} target="_blank" rel="noopener noreferrer" className="wa-btn">Chat with {SITE.name} on WhatsApp</a>
    </main>
  );
}
