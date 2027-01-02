import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";
import { omr } from "@/lib/format";
import { getMenu } from "@/lib/menuData";
import { setItemActive } from "../../menu-actions";

export default async function MenuAdmin() {
  await requireAdmin();
  const menu = await getMenu({ all: true });

  return (
    <>
      <h1>Menu</h1>
      <p className="adm-muted">Tap a dish to edit its price or name. Use the switch to hide a dish that&apos;s sold out. Changes show on the site straight away.</p>

      {menu.map((c) => (
        <section key={c.id} className="adm-cat">
          <div className="adm-cat-head">
            <div>
              <strong>{c.name}</strong>
              <span className="adm-muted"> · {c.pack ? `packs of ${c.packSize}` : "per portion"}{c.active ? "" : " · hidden"}</span>
            </div>
            <Link href={`/admin/menu/category/${c.id}`} className="adm-link">Edit</Link>
          </div>

          {c.items.map((it) => (
            <div key={it.id} className={`adm-item${it.active ? "" : " adm-item--off"}`}>
              <Link href={`/admin/menu/item/${it.id}`} className="adm-item-main">
                <span className="adm-item-name">{it.full}</span>
                <span className="adm-muted">OMR {omr(it.price)}{c.pack ? " / pack" : ""}</span>
              </Link>
              <form action={setItemActive}>
                <input type="hidden" name="id" value={it.id} />
                <input type="hidden" name="to" value={it.active ? "off" : "on"} />
                <button className={`adm-switch${it.active ? " on" : ""}`} aria-label={it.active ? `Hide ${it.full}` : `Show ${it.full}`}>
                  <span>{it.active ? "On" : "Off"}</span>
                </button>
              </form>
            </div>
          ))}
          <Link href={`/admin/menu/item/new?category=${c.id}`} className="adm-add">+ Add dish to {c.name}</Link>
        </section>
      ))}

      <Link href="/admin/menu/category/new" className="adm-btn-outline">+ Add category</Link>
    </>
  );
}
