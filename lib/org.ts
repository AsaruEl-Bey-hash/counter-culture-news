/**
 * lib/org.ts
 *
 * Organization resolution for the signed-in user.
 *
 * A user can belong to more than one organization (for example, their personal
 * workspace plus the shared newsroom). Every server page and API route should
 * resolve the active organization the same way so they all read and write the
 * same data.
 *
 * Resolution order:
 *   1. The canonical newsroom organization, when the user is a member.
 *   2. The user's oldest membership (their personal workspace).
 */

import { db } from "@/lib/db";
import { AUTH_DISABLED } from "@/lib/auth-mode";
import type { OrgRole } from "@prisma/client";

/** Slug of the seeded newsroom organization. */
export const NEWSROOM_ORG_SLUG = "counter-culture-news";

export interface ActiveMembership {
  organizationId: string;
  role: OrgRole;
}

export async function getActiveMembership(
  userId: string,
  preferredSlug: string = NEWSROOM_ORG_SLUG
): Promise<ActiveMembership | null> {
  const preferred = await db.organizationMember.findFirst({
    where: { userId, organization: { slug: preferredSlug } },
    select: { organizationId: true, role: true },
  });

  if (preferred) return preferred;

  const oldest = await db.organizationMember.findFirst({
    where: { userId },
    select: { organizationId: true, role: true },
    orderBy: { createdAt: "asc" },
  });

  if (oldest) return oldest;

  // Demo mode may run before any user exists — fall back to the seeded
  // newsroom organization so the app still renders.
  if (AUTH_DISABLED) {
    const org =
      (await db.organization.findFirst({
        where: { slug: preferredSlug },
        select: { id: true },
      })) ??
      (await db.organization.findFirst({ select: { id: true } }));

    if (org) {
      return { organizationId: org.id, role: "OWNER" };
    }
  }

  return null;
}

export async function getActiveOrgId(userId: string): Promise<string | null> {
  const membership = await getActiveMembership(userId);
  return membership?.organizationId ?? null;
}
