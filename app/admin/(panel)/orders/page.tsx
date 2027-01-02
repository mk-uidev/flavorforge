import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";
import { dayPart, omr, prettyDate, time12 } from "@/lib/format";
import { STATUS_LABEL, STATUSES, type OrderStatus } from "@/lib/orderStatus";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const TABS: { key: string; label: string }[] = [
  ...STATUSES.map((s) => ({ key: s, label: STATUS_LABEL[s] })),
  { key: "all", label: "All" },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status } = await searchParams;
  const tab = TABS.some((t) => t.key === status) ? (status as string) : "new"; // opens on Pending

  let q = supabaseAdmin()
    .from("orders")
    .select("id, order_no, kind, status, customer_name, guests, event_date, event_time, total_baisa, created_at")
    .neq("status", "draft")
    .order("created_at", { ascending: false })
    .limit(100);
  if (tab !== "all") q = q.eq("status", tab);
  const { data: orders } = await q;

  return (
    <>
      <h1>Orders</h1>
      <div className="adm-seg">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/orders?status=${t.key}`} className={tab === t.key ? "on" : ""}>{t.label}</Link>
        ))}
      </div>

      {!orders?.length ? (
        <p className="adm-empty">{tab === "new" ? "No pending orders. 🎉" : "Nothing here yet."}</p>
      ) : (
        <div className="adm-list">
          {orders.map((o) => {
            const time = o.event_time ? String(o.event_time).slice(0, 5) : "";
            return (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="adm-order">
                <div className="adm-order-top">
                  <strong>{o.order_no}</strong>
                  <span className="adm-badge" data-status={o.status}>{STATUS_LABEL[o.status as OrderStatus]}</span>
                </div>
                <div className="adm-order-name">{o.customer_name || "No name"}</div>
                <div className="adm-muted">
                  {o.kind === "catering" ? `Catering · ${o.guests ?? "?"} guests` : "Menu order"}
                  {o.event_date ? ` · ${prettyDate(o.event_date)}` : ""}
                  {time ? ` · ${time12(time)} (${dayPart(time)})` : ""}
                </div>
                <div className="adm-order-total">OMR {omr(o.total_baisa)}</div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
