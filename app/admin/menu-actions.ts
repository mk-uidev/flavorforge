"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const text = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max);
const isId = (v: string) => /^\d{1,12}$/.test(v);

/** Customers see menu changes straight away. */
function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/menu");
}

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

/** "1.200" (OMR) → 1200 (baisa). Returns null when it isn't a sensible price. */
function parsePrice(raw: string) {
  const n = Number(raw.replace(",", "."));
  const baisa = Math.round(n * 1000);
  return Number.isFinite(n) && baisa > 0 && baisa <= 1_000_000 ? baisa : null;
}

/** Quick switch in the list: show or hide a dish (e.g. sold out). */
export async function setItemActive(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id", 20);
  if (!isId(id)) return;
  await supabaseAdmin().from("menu_items").update({ active: formData.get("to") === "on" }).eq("id", id);
  refresh();
}

export async function saveItem(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id", 20); // "new" or an id
  const back = `/admin/menu/item/${id}`;
  const name = text(formData, "name", 80);
  const sub = text(formData, "sub", 40);
  const categoryId = text(formData, "category_id", 20);
  const price = parsePrice(text(formData, "price", 12));
  const active = formData.get("active") === "on";

  if (!name) fail(back, "Please enter a name.");
  if (!isId(categoryId)) fail(back, "Please choose a category.");
  if (price === null) fail(back, "Enter a price like 1.200 (OMR).");

  const db = supabaseAdmin();
  const fields = { name, sub: sub || null, category_id: Number(categoryId), price_baisa: price, active };
  if (id === "new") {
    const { data: last } = await db.from("menu_items").select("sort_order").eq("category_id", categoryId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
    const { error } = await db.from("menu_items").insert({ ...fields, sort_order: (last?.sort_order ?? 0) + 1 });
    if (error) fail(back, "Couldn't save. Please try again.");
  } else {
    if (!isId(id)) return;
    const { error } = await db.from("menu_items").update(fields).eq("id", id);
    if (error) fail(back, "Couldn't save. Please try again.");
  }
  refresh();
  redirect("/admin/menu");
}

export async function saveCategory(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id", 20);
  const back = `/admin/menu/category/${id}`;
  const name = text(formData, "name", 40);
  const active = formData.get("active") === "on";
  const packSize = Number(text(formData, "pack_size", 4) || 15);
  if (!name) fail(back, "Please enter a name.");
  if (!Number.isInteger(packSize) || packSize < 1 || packSize > 500) fail(back, "Pieces per pack must be a whole number from 1 to 500.");

  const db = supabaseAdmin();
  if (id === "new") {
    const { data: last } = await db.from("menu_categories").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    const { error } = await db.from("menu_categories").insert({ name, active, pack: formData.get("pack") === "on", pack_size: packSize, sort_order: (last?.sort_order ?? 0) + 1 });
    if (error) fail(back, "Couldn't save. Please try again.");
  } else {
    if (!isId(id)) return;
    // "pack" is fixed once created: it changes how quantities and the frying charge are worked out.
    const { error } = await db.from("menu_categories").update({ name, active, ...(formData.has("pack_size") ? { pack_size: packSize } : {}) }).eq("id", id);
    if (error) fail(back, "Couldn't save. Please try again.");
  }
  refresh();
  redirect("/admin/menu");
}
