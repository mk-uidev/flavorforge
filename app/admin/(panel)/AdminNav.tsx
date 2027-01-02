"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV } from "@/lib/adminNav";

/** Bottom tab bar (phone-first). Add pages in lib/adminNav.ts. */
export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="adm-tabbar" aria-label="Admin">
      {ADMIN_NAV.map((n) => {
        const on = "exact" in n && n.exact ? path === n.href : path === n.href || path.startsWith(`${n.href}/`);
        return (
          <Link key={n.href} href={n.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
