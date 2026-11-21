/**
 * lib/auth-mode.ts
 *
 * Single-user / demo mode.
 *
 * Set AUTH_DISABLED="true" in .env.local to open the app without signing in.
 * Every `auth()` call resolves to the seeded Editor-in-Chief account (or the
 * first available user), so server pages and API routes keep working normally.
 *
 * SECURITY: Never enable this on a public deployment.
 */

import type { Session } from "next-auth";
import { db } from "@/lib/db";
import { AUTH_DISABLED } from "@/lib/auth-flag";

export { AUTH_DISABLED };

const DEMO_EMAIL = process.env.DEMO_USER_EMAIL ?? "eic@rebelrelay.local";

const USER_FIELDS = {
  id: true,
  name: true,
  email: true,
  image: true,
} as const;

export async function getDemoSession(): Promise<Session> {
  const user =
    (await db.user.findFirst({
      where: { email: DEMO_EMAIL },
      select: USER_FIELDS,
    })) ??
    (await db.user.findFirst({
      orderBy: { createdAt: "asc" },
      select: USER_FIELDS,
    })) ?? {
      id: "demo",
      name: "Editor-in-Chief",
      email: DEMO_EMAIL,
      image: null,
    };

  return {
    user,
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  };
}
