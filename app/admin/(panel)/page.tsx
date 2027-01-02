import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";
import { omr } from "@/lib/format";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Oman has no daylight saving: always UTC+4. "Today" must follow Oman's clock, not the server's (UTC on Vercel).
const OMAN_OFFSET_MS = 4 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const RANGES = [
  { key: "today", label: "Today", days: 0 },
  { key: "week", label: "Week", days: 7 }, // last 7 days including today
  { key: "month", label: "Month", days: 30 }, // last 30 days including today
  { key: "all", label: "All", days: null },
] as const;

function sinceISO(days: number | null) {
  if (days === null) return null;
  const omanNow = new Date(Date.now() + OMAN_OFFSET_MS);
  const midnightOman = Date.UTC(omanNow.getUTCFullYear(), omanNow.getUTCMonth(), omanNow.getUTCDate()) - OMAN_OFFSET_MS;
  return new Date(midnightOman - Math.max(0, days - 1) * DAY_MS).toISOString();
}

export default async function Overview({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const { range } = await searchParams;
  const active = RANGES.find((r) => r.key === range) ?? RANGES[0];
  const since = sinceISO(active.days);

  const db = supabaseAdmin();
  let q = db.from("orders").select("status, total_baisa").neq("status", "draft");
  if (since) q = q.gte("created_at", since);
  const [{ data }, { count: pending }] = await Promise.all([
    q,
    // Waiting orders are shown regardless of the period: they always need an answer.
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);
  const rows = data ?? [];
  const waiting = pending ?? 0;
  const counted = rows.filter((r) => r.status !== "rejected"); // rejected orders don't count towards the total

  return (
    <>
      <Link href="/admin/orders?status=new" className={`adm-hero${waiting ? " adm-hero--alert" : ""}`}>
        <span className="adm-hero-num">{waiting}</span>
        <span>{waiting === 1 ? "order is waiting for you" : "orders are waiting for you"}</span>
        <span className="adm-hero-go">{waiting ? "Review now →" : "All caught up"}</span>
      </Link>

      <div className="adm-seg">
        {RANGES.map((r) => (
          <Link key={r.key} href={`/admin?range=${r.key}`} className={active.key === r.key ? "on" : ""}>{r.label}</Link>
        ))}
      </div>

      <div className="adm-tiles">
        <div className="adm-tile"><span className="adm-muted">Orders</span><strong>{counted.length}</strong></div>
        <div className="adm-tile"><span className="adm-muted">Total</span><strong>OMR {omr(counted.reduce((a, r) => a + r.total_baisa, 0))}</strong></div>
        <div className="adm-tile"><span className="adm-muted">Accepted</span><strong>{rows.filter((r) => r.status === "accepted").length}</strong></div>
        <div className="adm-tile"><span className="adm-muted">Rejected</span><strong>{rows.filter((r) => r.status === "rejected").length}</strong></div>
      </div>
    </>
  );
}
