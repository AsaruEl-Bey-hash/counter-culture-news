import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getActiveOrgId as getOrgId } from "@/lib/org";
import { z } from "zod";

const CreateSourceSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  url: z.string().url(),
  feedUrl: z.string().url().nullable().optional(),
  connectionType: z.enum([
    "RSS",
    "ATOM",
    "API",
    "SCRAPE",
    "SEARCH",
    "MANUAL",
    "GITHUB_RELEASES",
    "SITEMAP",
  ]),
  category: z.enum([
    "NEWS",
    "WORLD",
    "US_POLITICS",
    "BUSINESS",
    "ECONOMY",
    "TECHNOLOGY",
    "AI",
    "CYBERSECURITY",
    "SCIENCE",
    "RESEARCH",
    "SOCIAL_MEDIA",
    "ENTERTAINMENT",
    "LOCAL",
    "INTERNATIONAL",
    "GOVERNMENT",
    "OFFICIAL_STATEMENTS",
    "PUBLIC_RECORDS",
    "INDEPENDENT_MEDIA",
  ]),
  priority: z.number().int().min(1).max(10).optional().default(5),
  refreshIntervalMin: z.number().int().min(5).max(1440).optional().default(15),
  languages: z.array(z.string()).optional().default(["en"]),
  regions: z.array(z.string()).optional().default([]),
  keywords: z.array(z.string()).optional().default([]),
  requiresAuth: z.boolean().optional().default(false),
  rateLimit: z.string().max(200).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

// GET /api/sources — list all sources for the user's org
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization found" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") ?? undefined;
  const enabled = searchParams.get("enabled");

  const sources = await db.source.findMany({
    where: {
      organizationId: orgId,
      ...(category ? { category: category as never } : {}),
      ...(enabled !== null
        ? { isEnabled: enabled === "true" }
        : {}),
    },
    orderBy: [{ priority: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      url: true,
      feedUrl: true,
      connectionType: true,
      category: true,
      status: true,
      isEnabled: true,
      priority: true,
      refreshIntervalMin: true,
      languages: true,
      regions: true,
      keywords: true,
      requiresAuth: true,
      rateLimit: true,
      apiLimitations: true,
      lastFetchedAt: true,
      lastSuccessAt: true,
      lastErrorAt: true,
      lastErrorMsg: true,
      consecutiveErrors: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { feedItems: true } },
    },
  });

  return NextResponse.json({ sources });
}

// POST /api/sources — create a new source
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = CreateSourceSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.issues },
      { status: 400 }
    );

  const data = parsed.data;

  if (data.feedUrl) {
    const feedUrl = new URL(data.feedUrl);
    if (["youtube.com", "www.youtube.com"].includes(feedUrl.hostname)) {
      const channelId = feedUrl.searchParams.get("channel_id");
      if (feedUrl.protocol !== "https:" || feedUrl.pathname !== "/feeds/videos.xml" || !channelId || !/^UC[a-zA-Z0-9_-]{22}$/.test(channelId)) {
        return NextResponse.json(
          { error: "YouTube feeds must use the channel RSS URL with a valid channel_id." },
          { status: 400 }
        );
      }
    }
  }

  // Check slug uniqueness within org
  const existing = await db.source.findUnique({
    where: { organizationId_slug: { organizationId: orgId, slug: data.slug } },
  });
  if (existing)
    return NextResponse.json(
      { error: "A source with that slug already exists." },
      { status: 409 }
    );

  const source = await db.source.create({
    data: {
      ...data,
      feedUrl: data.feedUrl ?? null,
      rateLimit: data.rateLimit ?? null,
      notes: data.notes ?? null,
      status: "DISCONNECTED",
      isEnabled: false, // always starts disabled until tested
      organizationId: orgId,
    },
  });

  return NextResponse.json({ source }, { status: 201 });
}
