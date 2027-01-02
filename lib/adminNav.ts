/** Sidebar entries of the admin panel. To add a page: create it under app/admin/(panel)/ and add a line here. */
export const ADMIN_NAV = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/menu", label: "Menu" },
] as const;
