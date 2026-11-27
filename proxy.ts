import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/** Everything except the login page, its endpoint and static assets requires a session. */
export async function proxy(req: NextRequest) {
  if (await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }

  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const next = req.nextUrl.pathname + req.nextUrl.search;
  const login = req.nextUrl.clone();
  login.pathname = "/login";
  login.search = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!(?:login|api/login)(?:/|$)|_next/static|_next/image|favicon\\.ico|robots\\.txt).*)"],
};
