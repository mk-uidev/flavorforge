import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

/** Customer tapped "Confirm & send on WhatsApp": draft → new. Safe to call twice. */
export async function POST(req: Request) {
  const { token } = (await req.json().catch(() => ({}))) as { token?: string };
  if (typeof token !== "string" || !/^[a-f0-9]{16}$/.test(token)) return Response.json({ error: "bad-request" }, { status: 400 });
  const { error } = await supabaseAdmin()
    .from("orders")
    .update({ status: "new", confirmed_at: new Date().toISOString() })
    .eq("receipt_token", token)
    .eq("status", "draft");
  return error ? Response.json({ error: "failed" }, { status: 502 }) : Response.json({ ok: true });
}
