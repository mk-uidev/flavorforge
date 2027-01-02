import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { saveCategory } from "../../../../menu-actions";

export default async function CategoryForm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { error } = await searchParams;
  if (id !== "new" && !/^\d{1,12}$/.test(id)) notFound();

  let cat: { name: string; pack: boolean; pack_size: number; active: boolean } | null = null;
  if (id !== "new") {
    const { data } = await supabaseAdmin().from("menu_categories").select("name, pack, pack_size, active").eq("id", id).maybeSingle();
    if (!data) notFound();
    cat = data;
  }

  return (
    <>
      <Link href="/admin/menu" className="adm-back">← Menu</Link>
      <h1>{cat ? "Edit category" : "Add category"}</h1>
      <form action={saveCategory} className="adm-form">
        <input type="hidden" name="id" value={id} />
        {error && <p className="adm-error" role="alert">{error}</p>}
        <label className="adm-field">Name
          <input name="name" className="adm-input" defaultValue={cat?.name ?? ""} maxLength={40} required />
        </label>
        {cat ? (
          <p className="adm-muted">{cat.pack ? "Sold in packs (frozen snacks). This can't be changed after the category is created." : "Sold per portion. This can't be changed after the category is created."}</p>
        ) : (
          <label className="adm-check"><input type="checkbox" name="pack" /> Sold in packs (frozen snacks, with the frying option)</label>
        )}
        {(cat ? cat.pack : true) && (
          <label className="adm-field">Pieces per pack <span className="adm-muted">(only used if sold in packs)</span>
            <input name="pack_size" className="adm-input" inputMode="numeric" defaultValue={cat?.pack_size ?? 15} maxLength={3} />
          </label>
        )}
        <label className="adm-check"><input type="checkbox" name="active" defaultChecked={cat?.active ?? true} /> Show this category on the menu</label>
        <button className="adm-btn adm-btn--primary">Save</button>
      </form>
    </>
  );
}
