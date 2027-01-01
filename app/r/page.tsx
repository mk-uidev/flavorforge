import type { Metadata } from "next";
import { headers } from "next/headers";
import { SITE } from "@/lib/config";
import { omr } from "@/lib/format";
import { parseReceipt } from "@/lib/receiptData";
import { waLink } from "@/lib/format";

type SP = Promise<Record<string, string | string[] | undefined>>;

const toParams = (raw: Record<string, string | string[] | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string") p.set(k, v);
  return p;
};

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const p = toParams(await searchParams);
  const d = parseReceipt(p);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const title = d ? `${d.kind === "catering" ? "Catering order" : "Order"}${d.orderNo ? ` ${d.orderNo}` : ""}${d.name ? ` · ${d.name}` : ""} · OMR ${omr(d.total)}` : "Receipt";
  return {
    title: `${title} — ${SITE.name}`,
    description: d ? `${d.items.length} item${d.items.length > 1 ? "s" : ""} · ${SITE.name}` : SITE.name,
    robots: { index: false, follow: false },
    openGraph: { title, siteName: SITE.name, images: [{ url: `${origin}/r/image?${p.toString()}`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ReceiptPage({ searchParams }: { searchParams: SP }) {
  const p = toParams(await searchParams);
  const d = parseReceipt(p);
  if (!d) return <main className="app" style={{ padding: 24 }}><p className="muted">This receipt link isn&apos;t valid.</p></main>;
  p.set("v", "full");
  return (
    <main className="app" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/r/image?${p.toString()}`} alt="Order receipt" style={{ width: "100%", height: "auto", borderRadius: 16 }} />
      <a href={waLink()} target="_blank" rel="noopener noreferrer" className="wa-btn">Chat with {SITE.name} on WhatsApp</a>
    </main>
  );
}
