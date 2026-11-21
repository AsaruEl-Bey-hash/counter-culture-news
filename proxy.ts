import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { authConfig } from "@/lib/auth.config";
import { AUTH_DISABLED } from "@/lib/auth-flag";

const { auth } = NextAuth(authConfig);

// Routes that require authentication
const protectedPaths = [
  "/dashboard",
  "/agents",
  "/teams",
  "/tasks",
  "/reality-check",
  "/sources",
  "/streams",
  "/stories",
  "/tech",
  // EIC is auth-protected here; OWNER enforcement is in lib/eic/auth.ts
  "/eic",
];
// Routes only for unauthenticated users
const authPaths = ["/login", "/register"];

const withAuth = auth(
  (req: NextRequest & { auth: { user?: unknown } | null }) => {
    const { pathname } = req.nextUrl;
    const isAuthenticated = !!req.auth?.user;

    const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
    const isAuthPage = authPaths.some((p) => pathname.startsWith(p));

    if (isProtected && !isAuthenticated) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (isAuthPage && isAuthenticated) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  }
);

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  if (AUTH_DISABLED) {
    // Demo mode: never show the login/register pages.
    const isAuthPage = authPaths.some((p) => req.nextUrl.pathname.startsWith(p));
    if (isAuthPage) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  // Auth.js types the second argument as a route context, but at runtime the
  // proxy/middleware wrapper receives the fetch event. It only uses the request.
  return withAuth(req as never, event as never);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
