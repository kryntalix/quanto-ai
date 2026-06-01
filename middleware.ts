import { NextResponse, type NextRequest } from "next/server";

/**
 * Password gate for the entire app.
 *
 * Strategy: a deterministic SHA-256 token is generated from APP_PASSWORD
 * on the server, set as an httpOnly cookie after a successful /api/auth
 * login, and verified by this Edge middleware on every request.
 */

const PUBLIC_ROUTES = ["/login", "/api/auth"];
const PUBLIC_ASSET_PREFIXES = [
  "/_next",
  "/favicon.ico",
  "/backgrounds",
  "/generated", // generated assets need to be viewable in <video> tag once authed; cookie still required
];

const COOKIE_NAME = "quanto-auth";
const TOKEN_SALT = "::quanto-auth-v1";

async function expectedToken(): Promise<string | null> {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return null;
  const data = new TextEncoder().encode(pw + TOKEN_SALT);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function isPublic(pathname: string): boolean {
  if (PUBLIC_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"))) return true;
  if (PUBLIC_ASSET_PREFIXES.some((p) => pathname.startsWith(p))) {
    // generated/ still needs auth
    if (pathname.startsWith("/generated")) return false;
    return true;
  }
  return false;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (isPublic(pathname)) return NextResponse.next();

  // If APP_PASSWORD is unset (e.g. local dev), let everything through.
  const expected = await expectedToken();
  if (!expected) return NextResponse.next();

  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (token === expected) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  if (pathname !== "/") url.searchParams.set("from", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
