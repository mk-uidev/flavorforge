import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Server-only client with the secret key (bypasses row-level security). Never import this in client components. */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase env vars are missing");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const RECEIPT_BUCKET = "receipts";
