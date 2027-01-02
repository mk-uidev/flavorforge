import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { omr } from "@/lib/format";
import { getMenu } from "@/lib/menuData";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { saveItem } from "../../../../menu-actions";

export default async function ItemForm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ category?: string; error?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { category, error } = await searchParams;
  if (id !== "new" && !/^\d{1,12}$/.test(id)) notFound();

  const menu = await getMenu({ all: true });
  let item: { name: string; sub: string | null; price_baisa: number; active: boolean; category_id: number } | null = null;
  if (id !== "new") {
    const { data } = await supabaseAdmin().from("menu_items").select("name, sub, price_baisa, active, category_id").eq("id", id).maybeSingle();
    if (!data) notFound();
    item = data;
  }
  const catId = String(item?.category_id ?? category ?? menu[0]?.id ?? "");

  return (
    <>
      <Link href="/admin/menu" className="adm-back">← Menu</Link>
      <h1>{item ? "Edit dish" : "Add dish"}</h1>
      <form action={saveItem} className="adm-form">
        <input type="hidden" name="id" value={id} />
        {error && <p className="adm-error" role="alert">{error}</p>}
        <label className="adm-field">Name
          <input name="name" className="adm-input" defaultValue={item?.name ?? ""} maxLength={80} required />
        </label>
        <label className="adm-field">Note <span className="adm-muted">(optional, shown after the name, e.g. &ldquo;samosa&rdquo;)</span>
          <input name="sub" className="adm-input" defaultValue={item?.sub ?? ""} maxLength={40} />
        </label>
        <label className="adm-field">Price (OMR)
          <input name="price" className="adm-input" inputMode="decimal" placeholder="1.200" defaultValue={item ? omr(item.price_baisa) : ""} required />
        </label>
        <label className="adm-field">Category
          <select name="category_id" className="adm-input" defaultValue={catId}>
            {menu.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="adm-check"><input type="checkbox" name="active" defaultChecked={item?.active ?? true} /> Available to order</label>
        <button className="adm-btn adm-btn--primary">Save</button>
      </form>
    </>
  );
}
