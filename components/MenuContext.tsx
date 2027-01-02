"use client";

import { createContext, useContext, useMemo } from "react";
import type { Category, MenuItem } from "@/lib/menu";

type Value = { menu: Category[]; allItems: MenuItem[] };
const Ctx = createContext<Value>({ menu: [], allItems: [] });

/** Gives the customer screens the menu that the server loaded from Supabase. */
export function MenuProvider({ menu, children }: { menu: Category[]; children: React.ReactNode }) {
  const value = useMemo(() => ({ menu, allItems: menu.flatMap((c) => c.items) }), [menu]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useMenu = () => useContext(Ctx);
