import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const CreateAIModelSchema = z.object({
  name: z.string().min(1).max(200),
  developer: z.string().min(1).max(200),
  family: z.string().max(200).optional().nullable(),
  version: z.string().max(100).optional().nullable(),
  previousVersion: z.string().max(100).optional().nullable(),
  releaseType: z.enum([
    "NEW_MODEL", "MAJOR_RELEASE", "MODEL_UPDATE", "PREVIEW",
    "EXPERIMENTAL", "OPEN_WEIGHT_RELEASE", "RESEARCH_MODEL",
    "API_UPDATE", "PRODUCT_LAUNCH", "BENCHMARK_UPDATE",
  ]),
  announcedAt: z.string().datetime().optional().nullable(),
  releasedAt: z.string().datetime().optional().nullable(),
  announcementUrl: z.string().url(),
  modelType: z.string().max(100).optional().nullable(),
  isOpenWeight: z.boolean().optional().nullable(),
  license: z.string().max(200).optional().nullable(),
  contextWindow: z.number().int().positive().optional().nullable(),
  isMultimodal: z.boolean().optional().nullable(),
  hasCodeCapability: z.boolean().optional().nullable(),
  hasReasoningCapability: z.boolean().optional().nullable(),
  hasAgentCapability: z.boolean().optional().nullable(),
  apiAvailable: z.boolean().optional().nullable(),
  pricingUrl: z.string().url().optional().nullable(),
  newCapabilities: z.string().optional().nullable(),
  benchmarkClaims: z.string().optional().nullable(),
  officialSources: z.array(z.string()).optional().default([]),
  independentReporting: z.array(z.string()).optional().default([]),
  notes: z.string().optional().nullable(),
});

async function getOrgId(userId: string): Promise<string | null> {
  const m = await db.organizationMember.findFirst({
    where: { userId },
    select: { organizationId: true },
    orderBy: { createdAt: "asc" },
  });
  return m?.organizationId ?? null;
}

// GET /api/tech/models — list AI model releases for the org
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const developer = searchParams.get("developer") ?? undefined;
  const modelType = searchParams.get("modelType") ?? undefined;
  const releaseType = searchParams.get("releaseType") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "50", 10)));

  const where = {
    organizationId: orgId,
    ...(developer ? { developer: { contains: developer, mode: "insensitive" as const } } : {}),
    ...(modelType ? { modelType } : {}),
    ...(releaseType ? { releaseType: releaseType as never } : {}),
    ...(search ? {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { developer: { contains: search, mode: "insensitive" as const } },
        { family: { contains: search, mode: "insensitive" as const } },
        { newCapabilities: { contains: search, mode: "insensitive" as const } },
      ],
    } : {}),
  };

  const [models, total] = await Promise.all([
    db.aIModel.findMany({
      where,
      orderBy: [{ releasedAt: "desc" }, { announcedAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.aIModel.count({ where }),
  ]);

  return NextResponse.json({
    models,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

// POST /api/tech/models — create a new AI model entry
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orgId = await getOrgId(session.user.id);
  if (!orgId)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = CreateAIModelSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });

  const data = parsed.data;

  const model = await db.aIModel.create({
    data: {
      ...data,
      announcedAt: data.announcedAt ? new Date(data.announcedAt) : null,
      releasedAt: data.releasedAt ? new Date(data.releasedAt) : null,
      organizationId: orgId,
    },
  });

  return NextResponse.json({ model }, { status: 201 });
}
