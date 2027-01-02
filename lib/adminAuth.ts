import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, createAdminToken, SESSION_SECONDS, verifyAdminToken } from "./adminSession";

const digest = (s: string) => createHash("sha256").update(s).digest();

/** The one admin account comes from environment variables (never from the source code). */
export function checkCredentials(username: string, password: string) {
  const u = process.env.ADMIN_USERNAME;
  const p = process.env.ADMIN_PASSWORD;
  if (!u || !p) return false;
  const userOk = timingSafeEqual(digest(username), digest(u));
  const passOk = timingSafeEqual(digest(password), digest(p));
  return userOk && passOk;
}

export async function startAdminSession() {
  const token = await createAdminToken();
  if (!token) return false;
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return true;
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin() {
  return verifyAdminToken((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** Call at the top of every admin page and every admin server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
