import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

async function getOrgId(userId: string): Promise<string | null> {
  const m = await db.organizationMember.findFirst({
    where: { userId },
    select: { organizationId: true },
    orderBy: { createdAt: "asc" },
  });
  return m?.organizationId ?? null;
}

// GET /api/reality-check/[id] — fetch a single evidence item with sources
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const { id } = await params;

  const item = await db.evidenceItem.findFirst({
    where: { id, organizationId: orgId },
    include: { sources: { orderBy: { createdAt: "asc" } } },
  });

  if (!item)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ item });
}

// PATCH /api/reality-check/[id] — update status/notes/confidence (human review)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const { id } = await params;

  const item = await db.evidenceItem.findFirst({
    where: { id, organizationId: orgId },
    select: { id: true },
  });
  if (!item)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));

  const allowedFields = [
    "verificationStatus", "confidenceScore", "analysisNotes",
    "humanReviewedAt", "humanReviewedBy",
  ];

  const updates: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (field in body) updates[field] = body[field];
  }

  if (body.humanReviewedAt !== undefined) {
    updates.humanReviewedAt = body.humanReviewedAt ? new Date(body.humanReviewedAt) : null;
  }

  const updated = await db.evidenceItem.update({
    where: { id },
    data: updates,
    include: { sources: { orderBy: { createdAt: "asc" } } },
  });

  return NextResponse.json({ item: updated });
}

// DELETE /api/reality-check/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const { id } = await params;

  const item = await db.evidenceItem.findFirst({
    where: { id, organizationId: orgId },
    select: { id: true },
  });
  if (!item)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.evidenceItem.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
