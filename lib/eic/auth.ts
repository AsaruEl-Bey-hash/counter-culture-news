/**
 * lib/eic/auth.ts
 *
 * Server-side EIC (Editor-in-Chief) authorization guard.
 *
 * SECURITY: This is the single enforcement point for EIC access.
 * - Checks valid session
 * - Checks OWNER role in the org
 * - All EIC server components and API routes must call requireEIC()
 * - The UI hiding buttons is NOT security — this server check is.
 */

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

export interface EICContext {
  userId: string;
  orgId: string;
  userName: string | null;
  userEmail: string;
}

/**
 * Use in Server Components and Server Actions.
 * Redirects to /login if unauthenticated, /dashboard if not OWNER.
 */
export async function requireEIC(): Promise<EICContext> {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true, role: true },
    orderBy: { createdAt: "asc" },
  });

  if (!membership || membership.role !== "OWNER") {
    // Not an owner — redirect to dashboard, not an error page
    redirect("/dashboard");
  }

  return {
    userId: session.user.id,
    orgId: membership.organizationId,
    userName: session.user.name ?? null,
    userEmail: session.user.email ?? "",
  };
}

/**
 * Use in API route handlers.
 * Returns a 401/403 NextResponse on failure, or the EICContext on success.
 */
export async function requireEICApi(): Promise<
  { ok: true; ctx: EICContext } | { ok: false; response: NextResponse }
> {
  const session = await auth();

  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true, role: true },
    orderBy: { createdAt: "asc" },
  });

  if (!membership || membership.role !== "OWNER") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden — Editor-in-Chief access required" },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    ctx: {
      userId: session.user.id,
      orgId: membership.organizationId,
      userName: session.user.name ?? null,
      userEmail: session.user.email ?? "",
    },
  };
}
