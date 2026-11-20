/**
 * lib/eic/audit.ts
 *
 * Server-side audit log writer for EIC administrative actions.
 *
 * RULES:
 * - Never log passwords, API keys, secrets, or session tokens
 * - detail field is JSON — only log changed field names and safe values
 * - All EIC mutations should call logAdminAction
 */

import { db } from "@/lib/db";

export type AuditAction =
  // Auth
  | "eic.login"
  | "eic.logout"
  // Articles
  | "article.create"
  | "article.update"
  | "article.publish"
  | "article.unpublish"
  | "article.delete"
  | "article.revision.restore"
  | "article.ai_revision.accept"
  | "article.ai_revision.reject"
  // Agents
  | "agent.update"
  | "agent.enable"
  | "agent.disable"
  | "agent.profile.change"
  // Reality Check
  | "evidence.verify"
  | "evidence.human_review"
  | "evidence.delete"
  // Editorial
  | "directive.create"
  | "directive.update"
  | "directive.deactivate"
  | "theme.create"
  | "theme.update"
  | "theme.delete"
  // Sources
  | "source.create"
  | "source.enable"
  | "source.disable"
  | "source.delete"
  // Meetings
  | "meeting.create"
  | "meeting.close"
  // System
  | "system.settings.change"
  | "terminal.command";

export interface AuditParams {
  action: AuditAction;
  userId: string;
  orgId: string;
  entityType?: string;
  entityId?: string;
  entityTitle?: string;
  detail?: Record<string, unknown>;
  req?: { headers: { get: (key: string) => string | null } };
}

export async function logAdminAction(params: AuditParams): Promise<void> {
  try {
    const ipAddress = params.req?.headers.get("x-forwarded-for")
      ?? params.req?.headers.get("x-real-ip")
      ?? null;
    const userAgent = params.req?.headers.get("user-agent") ?? null;

    await db.adminAuditLog.create({
      data: {
        action: params.action,
        entityType: params.entityType ?? null,
        entityId: params.entityId ?? null,
        entityTitle: params.entityTitle ?? null,
        detail: params.detail ? JSON.stringify(params.detail) : null,
        ipAddress,
        userAgent,
        userId: params.userId,
        organizationId: params.orgId,
      },
    });
  } catch {
    // Audit log failure must never crash the main operation
    console.error("[audit] Failed to write audit log:", params.action);
  }
}
