// Signed-cookie session for the single admin. Uses Web Crypto so it works in both the proxy and server code.
export const ADMIN_COOKIE = "ff_admin";
export const SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 days

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function hmac(data: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 16) return null;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

/** Token format: <expiry unix seconds>.<signature> */
export async function createAdminToken() {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const sig = await hmac(exp);
  return sig ? `${exp}.${sig}` : null;
}

export async function verifyAdminToken(token: string | undefined) {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  const expected = await hmac(exp);
  if (!expected || expected.length !== sig.length) return false;
  let diff = 0; // constant-time compare
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
