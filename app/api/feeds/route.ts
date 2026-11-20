import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

// GET /api/feeds — paginated feed items with filters
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true },
  });
  if (!membership)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "50", 10)));
  const sourceId = searchParams.get("sourceId") ?? undefined;
  const category = searchParams.get("category") ?? undefined;
  const verificationStatus = searchParams.get("verificationStatus") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  const where = {
    source: { organizationId: membership.organizationId },
    ...(sourceId ? { sourceId } : {}),
    ...(category
      ? { source: { organizationId: membership.organizationId, category: category as never } }
      : {}),
    ...(verificationStatus
      ? { verificationStatus: verificationStatus as never }
      : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { excerpt: { contains: search, mode: "insensitive" as const } },
            { publisher: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    db.feedItem.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { retrievedAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        title: true,
        excerpt: true,
        originalUrl: true,
        publisher: true,
        author: true,
        publishedAt: true,
        retrievedAt: true,
        imageUrl: true,
        categories: true,
        isAiSummary: true,
        aiSummary: true,
        verificationStatus: true,
        verificationLink: true,
        unknownSource: true,
        source: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            connectionType: true,
            status: true,
          },
        },
      },
    }),
    db.feedItem.count({ where }),
  ]);

  return NextResponse.json({
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}
