import "server-only";
import { itemFullName, type Category } from "./menu";
import { supabaseAdmin } from "./supabaseAdmin";

/**
 * Reads the menu from Supabase.
 * Customers get only active categories/items; the admin (and the order server) ask for everything.
 */
export async function getMenu({ all = false }: { all?: boolean } = {}): Promise<Category[]> {
  const db = supabaseAdmin();
  const [{ data: cats }, { data: items }] = await Promise.all([
    db.from("menu_categories").select("id, name, pack, pack_size, active").order("sort_order").order("id"),
    db.from("menu_items").select("id, category_id, name, sub, price_baisa, active").order("sort_order").order("id"),
  ]);

  const menu = (cats ?? []).map((c) => ({
    id: String(c.id),
    name: c.name as string,
    pack: c.pack as boolean,
    packSize: c.pack_size as number,
    active: c.active as boolean,
    items: (items ?? [])
      .filter((i) => i.category_id === c.id)
      .map((i) => ({
        id: String(i.id),
        name: i.name as string,
        sub: (i.sub as string | null) ?? undefined,
        price: i.price_baisa as number,
        pack: c.pack as boolean,
        packSize: c.pack_size as number,
        full: itemFullName(i.name, i.sub),
        active: i.active as boolean,
      })),
  }));
  if (all) return menu;
  return menu
    .filter((c) => c.active)
    .map((c) => ({ ...c, items: c.items.filter((i) => i.active) }))
    .filter((c) => c.items.length > 0);
}
