import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const UpdateSourceSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  feedUrl: z.string().url().nullable().optional(),
  isEnabled: z.boolean().optional(),
  priority: z.number().int().min(1).max(10).optional(),
  refreshIntervalMin: z.number().int().min(5).max(1440).optional(),
  keywords: z.array(z.string()).optional(),
  regions: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  rateLimit: z.string().max(200).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

async function getSourceForUser(sourceId: string, userId: string) {
  const membership = await db.organizationMember.findFirst({
    where: { userId },
    select: { organizationId: true },
  });
  if (!membership) return null;

  return db.source.findFirst({
    where: { id: sourceId, organizationId: membership.organizationId },
  });
}

// PATCH /api/sources/[id] — update a source
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const source = await getSourceForUser(id, session.user.id);
  if (!source)
    return NextResponse.json({ error: "Source not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = UpdateSourceSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.issues },
      { status: 400 }
    );

  const updated = await db.source.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ source: updated });
}

// DELETE /api/sources/[id] — soft-delete (disable + mark disconnected)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const source = await getSourceForUser(id, session.user.id);
  if (!source)
    return NextResponse.json({ error: "Source not found" }, { status: 404 });

  // Soft delete — disable and mark unavailable; preserve historical feed items
  const updated = await db.source.update({
    where: { id },
    data: { isEnabled: false, status: "DISCONNECTED" },
  });

  return NextResponse.json({ source: updated });
}
