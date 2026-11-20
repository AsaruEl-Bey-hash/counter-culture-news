import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const CreateArticleSchema = z.object({
  title: z.string().min(3).max(500),
  subtitle: z.string().max(500).optional().nullable(),
  summary: z.string().max(2000).optional().nullable(),
  body: z.string().min(1).max(100000),
  category: z.string(),
  tags: z.array(z.string()).optional().default([]),
  regions: z.array(z.string()).optional().default([]),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "BREAKING"]).optional().default("NORMAL"),
  isBreaking: z.boolean().optional().default(false),
  isPinned: z.boolean().optional().default(false),
  imageUrl: z.string().url().optional().nullable(),
  imageCaption: z.string().max(500).optional().nullable(),
  sourceUrls: z.array(z.string()).optional().default([]),
  bylineAgentId: z.string().optional().nullable(),
  bylineAgentName: z.string().optional().nullable(),
  editorNotes: z.string().max(5000).optional().nullable(),
  feedItemId: z.string().optional().nullable(),
  evidenceItemId: z.string().optional().nullable(),
});

async function getOrgId(userId: string): Promise<string | null> {
  const m = await db.organizationMember.findFirst({
    where: { userId },
    select: { organizationId: true },
    orderBy: { createdAt: "asc" },
  });
  return m?.organizationId ?? null;
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");
}

// GET /api/articles — list articles for the org
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const status   = searchParams.get("status") ?? undefined;
  const category = searchParams.get("category") ?? undefined;
  const search   = searchParams.get("search") ?? undefined;
  const page     = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit    = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));

  const where = {
    organizationId: orgId,
    ...(status   ? { status: status as never } : {}),
    ...(category ? { category: category as never } : {}),
    ...(search   ? {
      OR: [
        { title:   { contains: search, mode: "insensitive" as const } },
        { summary: { contains: search, mode: "insensitive" as const } },
        { body:    { contains: search, mode: "insensitive" as const } },
        { tags:    { has: search } },
      ],
    } : {}),
  };

  const [items, total] = await Promise.all([
    db.article.findMany({
      where,
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, title: true, slug: true, subtitle: true,
        summary: true, status: true, category: true, tags: true,
        regions: true, priority: true, isPinned: true, isBreaking: true,
        imageUrl: true, bylineAgentName: true, wordCount: true,
        readingTimeMin: true, publishedAt: true, createdAt: true, updatedAt: true,
        _count: { select: { revisions: true, sections: true } },
      },
    }),
    db.article.count({ where }),
  ]);

  return NextResponse.json({
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

// POST /api/articles — create a new article
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = CreateArticleSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });

  const data = parsed.data;

  // Generate unique slug
  const baseSlug = slugify(data.title);
  const existing = await db.article.count({ where: { organizationId: orgId, slug: { startsWith: baseSlug } } });
  const slug = existing > 0 ? `${baseSlug}-${Date.now()}` : baseSlug;

  // Calculate word count + reading time from body
  const wordCount = data.body.trim().split(/\s+/).length;
  const readingTimeMin = Math.ceil(wordCount / 200);

  const article = await db.article.create({
    data: {
      title: data.title,
      slug,
      subtitle: data.subtitle ?? null,
      summary: data.summary ?? null,
      body: data.body,
      status: "DRAFT",
      category: data.category as never,
      tags: data.tags,
      regions: data.regions,
      priority: data.priority as never,
      isBreaking: data.isBreaking,
      isPinned: data.isPinned,
      imageUrl: data.imageUrl ?? null,
      imageCaption: data.imageCaption ?? null,
      sourceUrls: data.sourceUrls,
      bylineAgentId: data.bylineAgentId ?? null,
      bylineAgentName: data.bylineAgentName ?? null,
      editorNotes: data.editorNotes ?? null,
      feedItemId: data.feedItemId ?? null,
      evidenceItemId: data.evidenceItemId ?? null,
      wordCount,
      readingTimeMin,
      organizationId: orgId,
    },
  });

  // Save initial revision
  await db.articleRevision.create({
    data: {
      articleId: article.id,
      revisionNumber: 1,
      title: article.title,
      body: article.body,
      summary: article.summary,
      changeNote: "Initial draft",
      isAiGenerated: false,
    },
  });

  return NextResponse.json({ article }, { status: 201 });
}
