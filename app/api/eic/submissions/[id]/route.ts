import { z } from "zod";
import { db } from "@/lib/db";
import { requireEICApi } from "@/lib/eic/auth";

const UpdateSchema = z.object({
  status: z.enum(["NEW", "REVIEWING", "FOLLOW_UP", "ARCHIVED"]),
  staffNotes: z.string().max(5000),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authorization = await requireEICApi();
  if (!authorization.ok) return authorization.response;
  const { id } = await params;
  const parsed = UpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid review update." }, { status: 400 });

  const submission = await db.publicSubmission.findFirst({ where: { id, organizationId: authorization.ctx.orgId }, select: { id: true, title: true } });
  if (!submission) return Response.json({ error: "Submission not found." }, { status: 404 });

  await db.$transaction([
    db.publicSubmission.update({
      where: { id: submission.id },
      data: { ...parsed.data, reviewedAt: new Date(), reviewedBy: authorization.ctx.userId },
    }),
    db.adminAuditLog.create({ data: {
      action: "submission.review",
      entityType: "PublicSubmission",
      entityId: submission.id,
      entityTitle: submission.title,
      detail: JSON.stringify({ status: parsed.data.status }),
      userId: authorization.ctx.userId,
      organizationId: authorization.ctx.orgId,
    } }),
  ]);
  return Response.json({ success: true });
}
