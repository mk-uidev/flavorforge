import { requireAdmin } from "@/lib/adminAuth";
import { SITE } from "@/lib/config";
import { logout } from "../actions";
import AdminNav from "./AdminNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // pages and actions check again: layouts are not re-run on every navigation
  return (
    <div className="adm-app">
      <header className="adm-top">
        <div className="adm-brand">{SITE.name} <span>Admin</span></div>
        <form action={logout}><button className="adm-link-btn">Sign out</button></form>
      </header>
      <main className="adm-main">{children}</main>
      <AdminNav />
    </div>
  );
}
