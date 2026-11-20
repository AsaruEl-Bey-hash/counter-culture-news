import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const CreateEvidenceSchema = z.object({
  claimText: z.string().min(10).max(5000),
  context: z.string().max(5000).optional().nullable(),
  feedItemId: z.string().optional().nullable(),
  mediaUrl: z.string().url().optional().nullable(),
  mediaType: z.enum(["image", "audio", "video"]).optional().nullable(),
});

async function getOrgId(userId: string): Promise<string | null> {
  const m = await db.organizationMember.findFirst({
    where: { userId },
    select: { organizationId: true },
    orderBy: { createdAt: "asc" },
  });
  return m?.organizationId ?? null;
}

// GET /api/reality-check — list evidence items for the org
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));

  const where = {
    organizationId: orgId,
    ...(status ? { verificationStatus: status as never } : {}),
    ...(search ? {
      OR: [
        { claimText: { contains: search, mode: "insensitive" as const } },
        { analysisNotes: { contains: search, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const [items, total] = await Promise.all([
    db.evidenceItem.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        sources: {
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    db.evidenceItem.count({ where }),
  ]);

  return NextResponse.json({
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

// POST /api/reality-check — create a new evidence item (claim submission)
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = CreateEvidenceSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });

  const { claimText, context, feedItemId, mediaUrl, mediaType } = parsed.data;

  const item = await db.evidenceItem.create({
    data: {
      claimText,
      context: context ?? null,
      feedItemId: feedItemId ?? null,
      mediaUrl: mediaUrl ?? null,
      mediaType: mediaType ?? null,
      verificationStatus: "UNVERIFIED",
      confidenceScore: null,
      isAiAnalysis: false,
      humanReviewRequired: true, // always true per rules
      organizationId: orgId,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
