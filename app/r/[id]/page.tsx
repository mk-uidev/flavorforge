import type { Metadata } from "next";
import { list } from "@vercel/blob";
import { SITE } from "@/lib/config";
import { waLink } from "@/lib/format";
import { blobConfigured } from "@/lib/blobConfigured";

type Params = Promise<{ id: string }>;

async function find(id: string) {
  if (!/^[A-Za-z0-9_-]{6,30}$/.test(id) || !blobConfigured()) return null;
  const { blobs } = await list({ prefix: `receipts/${id}` });
  const full = blobs.find((b) => b.pathname === `receipts/${id}.png`);
  const card = blobs.find((b) => b.pathname === `receipts/${id}-card.png`);
  return full ? { full: full.url, card: card?.url ?? full.url } : null;
}

const orderNoOf = (id: string) => {
  const m = /^(ff)-([a-z0-9]{5})-[a-f0-9]{5}$/i.exec(id);
  return m ? `${m[1]}-${m[2]}`.toUpperCase() : "Receipt";
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const found = await find(id);
  return {
    title: `${orderNoOf(id)} — ${SITE.name}`,
    robots: { index: false, follow: false },
    openGraph: { title: `Order receipt${orderNoOf(id) !== "Receipt" ? ` ${orderNoOf(id)}` : ""}`, siteName: SITE.name, images: found ? [{ url: found.card, width: 1200, height: 630 }] : [] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ReceiptById({ params }: { params: Params }) {
  const found = await find((await params).id);
  if (!found) return <main className="app" style={{ padding: 24 }}><p className="muted">This receipt link isn&apos;t valid.</p></main>;
  return (
    <main className="app" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={found.full} alt="Order receipt" style={{ width: "100%", height: "auto", borderRadius: 16 }} />
      <a href={waLink()} target="_blank" rel="noopener noreferrer" className="wa-btn">Chat with {SITE.name} on WhatsApp</a>
    </main>
  );
}
