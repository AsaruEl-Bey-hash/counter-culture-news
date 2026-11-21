import { z } from "zod";
import { db } from "@/lib/db";
import { NEWSROOM_ORG_SLUG } from "@/lib/org";

const SubmissionSchema = z.object({
  type: z.enum(["STORY_IDEA", "TIP", "LOCAL_REPORT", "DOCUMENT_LEAD"]),
  title: z.string().trim().min(5).max(160),
  details: z.string().trim().min(30).max(12000),
  location: z.string().trim().max(160).optional().default(""),
  contactName: z.string().trim().max(120).optional().default(""),
  contactEmail: z.union([z.literal(""), z.string().trim().email().max(254)]).optional().default(""),
  aiAssisted: z.boolean().default(false),
  website: z.string().max(0).optional().default(""),
});

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 20_000) return Response.json({ error: "Submission is too large." }, { status: 413 });

  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = SubmissionSchema.safeParse(payload);
  if (!parsed.success) return Response.json({ error: "Please check the required fields and try again." }, { status: 400 });
  if (parsed.data.website) return Response.json({ success: true });

  const organization = await db.organization.findUnique({ where: { slug: NEWSROOM_ORG_SLUG }, select: { id: true } });
  if (!organization) return Response.json({ error: "The newsroom intake is temporarily unavailable." }, { status: 503 });

  await db.publicSubmission.create({
    data: {
      organizationId: organization.id,
      type: parsed.data.type,
      title: parsed.data.title,
      details: parsed.data.details,
      location: parsed.data.location || null,
      contactName: parsed.data.contactName || null,
      contactEmail: parsed.data.contactEmail || null,
      aiAssisted: parsed.data.aiAssisted,
    },
  });
  return Response.json({ success: true }, { status: 201 });
}
