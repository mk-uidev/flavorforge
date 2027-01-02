import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/adminSession";

// Quick redirect for visitors who are not logged in. This is only an "optimistic" check:
// every admin page and server action verifies the session again (see lib/adminAuth.ts).
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ok = await verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value);
  const isLogin = pathname === "/admin/login";

  if (isLogin) return ok ? NextResponse.redirect(new URL("/admin", req.url)) : NextResponse.next();
  if (!ok) {
    const url = new URL("/admin/login", req.url);
    if (pathname !== "/admin") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
