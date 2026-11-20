/**
 * lib/auth-bypass.ts
 *
 * Bypass auth for local/dev — returns a fake org membership.
 * AUTH BYPASS MODE — remove when login is fixed.
 */
import { db } from "@/lib/db";

export async function getBypassOrgId(): Promise<string | null> {
  return "cmwotllym0000agb7jhpbztwb";
}

export async function getBypassUserId(): Promise<string | null> {
  const user = await db.user.findFirst({ where: { email: "eic@rebelrelay.local" }, select: { id: true } });
  return user?.id ?? null;
}
