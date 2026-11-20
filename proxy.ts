import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// AUTH BYPASS — re-enable when login is working
export default function middleware(_req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
