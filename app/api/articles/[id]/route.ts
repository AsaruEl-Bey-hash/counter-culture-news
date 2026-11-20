import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const UpdateArticleSchema = z.object({
  title:          z.string().min(3).max(500).optional(),
  subtitle:       z.string().max(500).optional().nullable(),
  summary:        z.string().max(2000).optional().nullable(),
  body:           z.string().min(1).max(100000).optional(),
  status:         z.enum(["DRAFT","IN_REVIEW","VERIFIED","APPROVED","PUBLISHED","UNPUBLISHED","ARCHIVED"]).optional(),
  category:       z.string().optional(),
  tags:           z.array(z.string()).optional(),
  regions:        z.array(z.string()).optional(),
  priority:       z.enum(["LOW","NORMAL","HIGH","BREAKING"]).optional(),
  isBreaking:     z.boolean().optional(),
  isPinned:       z.boolean().optional(),
  imageUrl:       z.string().url().optional().nullable(),
  imageCaption:   z.string().max(500).optional().nullable(),
  sourceUrls:     z.array(z.string()).optional(),
  bylineAgentId:  z.string().optional().nullable(),
  bylineAgentName:z.string().optional().nullable(),
  editorNotes:    z.string().max(5000).optional().nullable(),
  changeNote:     z.string().max(500).optional(),
  isAiGenerated:  z.boolean().optional().default(false),
  createdByAgent: z.string().optional().nullable(),
});

async function getOrgId(userId: string): Promise<string | null> {
  const m = await db.organizationMember.findFirst({
    where: { userId },
    select: { organizationId: true },
    orderBy: { createdAt: "asc" },
  });
  return m?.organizationId ?? null;
}

// GET /api/articles/[id]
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
  const article = await db.article.findFirst({
    where: { id, organizationId: orgId },
    include: {
      sections:  { orderBy: { order: "asc" } },
      revisions: { orderBy: { revisionNumber: "desc" }, take: 20 },
    },
  });

  if (!article)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ article });
}

// PATCH /api/articles/[id]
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
  const existing = await db.article.findFirst({ where: { id, organizationId: orgId } });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = UpdateArticleSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });

  const data = parsed.data;

  // Recalculate word count if body changed
  const newBody = data.body ?? existing.body;
  const wordCount = newBody.trim().split(/\s+/).length;
  const readingTimeMin = Math.ceil(wordCount / 200);

  // Set publishedAt when transitioning to PUBLISHED
  const publishedAt =
    data.status === "PUBLISHED" && existing.status !== "PUBLISHED"
      ? new Date()
      : existing.publishedAt;

  const updated = await db.article.update({
    where: { id },
    data: {
      ...(data.title          !== undefined ? { title: data.title }                    : {}),
      ...(data.subtitle       !== undefined ? { subtitle: data.subtitle }              : {}),
      ...(data.summary        !== undefined ? { summary: data.summary }                : {}),
      ...(data.body           !== undefined ? { body: data.body, wordCount, readingTimeMin } : {}),
      ...(data.status         !== undefined ? { status: data.status as never, publishedAt } : {}),
      ...(data.category       !== undefined ? { category: data.category as never }     : {}),
      ...(data.tags           !== undefined ? { tags: data.tags }                      : {}),
      ...(data.regions        !== undefined ? { regions: data.regions }                : {}),
      ...(data.priority       !== undefined ? { priority: data.priority as never }     : {}),
      ...(data.isBreaking     !== undefined ? { isBreaking: data.isBreaking }          : {}),
      ...(data.isPinned       !== undefined ? { isPinned: data.isPinned }              : {}),
      ...(data.imageUrl       !== undefined ? { imageUrl: data.imageUrl }              : {}),
      ...(data.imageCaption   !== undefined ? { imageCaption: data.imageCaption }      : {}),
      ...(data.sourceUrls     !== undefined ? { sourceUrls: data.sourceUrls }          : {}),
      ...(data.bylineAgentId  !== undefined ? { bylineAgentId: data.bylineAgentId }    : {}),
      ...(data.bylineAgentName!== undefined ? { bylineAgentName: data.bylineAgentName }: {}),
      ...(data.editorNotes    !== undefined ? { editorNotes: data.editorNotes }        : {}),
    },
    include: {
      sections:  { orderBy: { order: "asc" } },
      revisions: { orderBy: { revisionNumber: "desc" }, take: 5 },
    },
  });

  // Save a new revision if title or body changed
  if (data.title !== undefined || data.body !== undefined) {
    const latestRevision = await db.articleRevision.findFirst({
      where: { articleId: id },
      orderBy: { revisionNumber: "desc" },
    });
    await db.articleRevision.create({
      data: {
        articleId: id,
        revisionNumber: (latestRevision?.revisionNumber ?? 0) + 1,
        title: updated.title,
        body: updated.body,
        summary: updated.summary,
        changeNote: data.changeNote ?? "Manual edit",
        isAiGenerated: data.isAiGenerated ?? false,
        createdByAgent: data.createdByAgent ?? null,
      },
    });
  }

  return NextResponse.json({ article: updated });
}

// DELETE /api/articles/[id]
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
  const existing = await db.article.findFirst({ where: { id, organizationId: orgId } });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.article.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
