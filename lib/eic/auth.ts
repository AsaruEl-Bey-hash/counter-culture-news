/**
 * lib/eic/auth.ts
 *
 * AUTH BYPASS MODE — re-enable session checks when login is fixed.
 */

import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export interface EICContext {
  userId: string;
  orgId: string;
  userName: string | null;
  userEmail: string;
}

async function getBypassContext(): Promise<EICContext> {
  // Use the first available org + user
  const membership = await db.organizationMember.findFirst({
    where: { organizationId: "cmwotllym0000agb7jhpbztwb" },
    select: { userId: true, organizationId: true },
  });
  const user = await db.user.findFirst({
    where: { email: "eic@rebelrelay.local" },
    select: { id: true, name: true, email: true },
  });
  return {
    userId: user?.id ?? "bypass",
    orgId: "cmwotllym0000agb7jhpbztwb",
    userName: user?.name ?? "Editor-in-Chief",
    userEmail: user?.email ?? "eic@rebelrelay.local",
  };
}

export async function requireEIC(): Promise<EICContext> {
  return getBypassContext();
}

export async function requireEICApi(): Promise<
  { ok: true; ctx: EICContext } | { ok: false; response: NextResponse }
> {
  const ctx = await getBypassContext();
  return { ok: true, ctx };
}
