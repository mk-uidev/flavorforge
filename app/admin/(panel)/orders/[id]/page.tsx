import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { dayPart, omr, prettyDate, time12 } from "@/lib/format";
import { ACTION_LABEL, NEXT_STATUS, STATUS_LABEL, type OrderStatus } from "@/lib/orderStatus";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { setOrderStatus } from "../../../actions";
import ConfirmButton from "../../ConfirmButton";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const db = supabaseAdmin();
  const [{ data: o }, { data: items }, { data: history }] = await Promise.all([
    db.from("orders").select("*").eq("id", id).maybeSingle(),
    db.from("order_items").select("*").eq("order_id", id).order("id"),
    db.from("order_status_history").select("*").eq("order_id", id).order("changed_at"),
  ]);
  if (!o) notFound();

  const status = o.status as OrderStatus;
  const moves = NEXT_STATUS[status];
  const time = o.event_time ? String(o.event_time).slice(0, 5) : "";
  const when = o.kind === "catering" ? "Event" : "Pickup";
  const fmt = (d: string) => new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Muscat", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <Link href={`/admin/orders?status=${status === "draft" ? "all" : status}`} className="adm-back">← Orders</Link>
      <div className="adm-titlebar">
        <h1>{o.order_no}</h1>
        <span className="adm-badge" data-status={status}>{STATUS_LABEL[status]}</span>
      </div>

      {moves.length > 0 && (
        <div className="adm-decide">
          {moves.map((to) => (
            <form key={to} action={setOrderStatus}>
              <input type="hidden" name="id" value={o.id} />
              <input type="hidden" name="to" value={to} />
              <ConfirmButton message={`${ACTION_LABEL[to]} ${o.order_no}? This can't be undone.`} className={`adm-big ${to === "rejected" ? "adm-big--no" : "adm-big--yes"}`}>
                {ACTION_LABEL[to]}
              </ConfirmButton>
            </form>
          ))}
        </div>
      )}

      <section className="adm-panel">
        <div className="adm-who">{o.customer_name || "No name"}</div>
        <div className="adm-muted">{o.kind === "catering" ? `Catering order · ${o.guests ?? "?"} guests` : "Menu order"}</div>
        <dl className="adm-dl">
          <dt>{when} date</dt><dd>{o.event_date ? prettyDate(o.event_date) : "—"}</dd>
          <dt>{when} time</dt><dd>{time ? `${time12(time)} · ${dayPart(time)}` : "—"}</dd>
          <dt>Frying</dt><dd>{o.fry ? "Fry for customer" : "Frozen"}</dd>
          <dt>Placed</dt><dd>{fmt(o.created_at)}</dd>
        </dl>
      </section>

      <section className="adm-panel">
        <h2>Items</h2>
        {items?.map((it) => (
          <div key={it.id} className="adm-line">
            <span><b>{it.qty}×</b> {it.name}</span>
            <span>{omr(it.line_baisa)}</span>
          </div>
        ))}
        {o.fry_cost_baisa > 0 && <div className="adm-line adm-muted"><span>Frying</span><span>{omr(o.fry_cost_baisa)}</span></div>}
        <div className="adm-line adm-total"><span>Total</span><span>OMR {omr(o.total_baisa)}</span></div>
      </section>

      <a className="adm-btn-outline" href={`/r/${o.receipt_token}`} target="_blank" rel="noopener noreferrer">View receipt</a>

      {history && history.length > 0 && (
        <p className="adm-muted adm-hist">{history.map((h) => `${STATUS_LABEL[h.to_status as OrderStatus]} · ${fmt(h.changed_at)}`).join("  →  ")}</p>
      )}
    </>
  );
}
