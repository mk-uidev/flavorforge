"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkCredentials, endAdminSession, requireAdmin, startAdminSession } from "@/lib/adminAuth";
import { canMove, isStatus, type OrderStatus } from "@/lib/orderStatus";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").slice(0, 100);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  if (!checkCredentials(username, password)) {
    await new Promise((r) => setTimeout(r, 700)); // slows down password guessing
    return { error: "Wrong username or password." };
  }
  if (!(await startAdminSession())) return { error: "Admin login isn't configured on the server." };
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}

/** Moves an order to a new status, only along the allowed transitions (lib/orderStatus.ts). */
export async function setOrderStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const to = formData.get("to");
  if (!/^[0-9a-f-]{36}$/.test(id) || !isStatus(to)) return;

  const db = supabaseAdmin();
  const { data: order } = await db.from("orders").select("status").eq("id", id).maybeSingle();
  if (!order || !canMove(order.status as OrderStatus, to)) return;

  // The extra .eq("status", current) makes sure two people can't apply conflicting changes at once.
  await db.from("orders").update({ status: to }).eq("id", id).eq("status", order.status);
  revalidatePath("/admin", "layout");
}
