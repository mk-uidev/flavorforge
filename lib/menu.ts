// Menu types. The menu itself lives in Supabase (tables menu_categories / menu_items)
// and is edited from the admin panel (Admin → Menu). See lib/menuData.ts.

export type MenuItem = {
  id: string;
  name: string;
  sub?: string;
  price: number; // baisa: 1200 = OMR 1.200
  pack: boolean; // frozen snacks sold in packs
  packSize: number; // pieces per pack (from its category)
  full: string;
  active: boolean;
};

export type Category = {
  id: string;
  name: string;
  pack: boolean;
  packSize: number;
  active: boolean;
  items: MenuItem[];
};

export const itemFullName = (name: string, sub?: string | null) => (sub ? `${name} ${sub}` : name);
