import type { DefaultSession } from "next-auth";

// Extend NextAuth session types so session.user.id is typed
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}

// ─────────────────────────────────────────────
// Shared domain types
// ─────────────────────────────────────────────

export type OrgRole = "OWNER" | "ADMIN" | "EDITOR" | "VIEWER";

export type TaskStatus =
  | "PENDING"
  | "RUNNING"
  | "REVIEW"
  | "DONE"
  | "FAILED"
  | "CANCELLED";

export type TaskPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type RunStatus = "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED";

export type MessageRole = "SYSTEM" | "USER" | "ASSISTANT" | "TOOL";

export type VerificationStatus =
  | "CONFIRMED"
  | "PARTIALLY_CONFIRMED"
  | "DISPUTED"
  | "CONTRADICTED"
  | "UNVERIFIED"
  | "UNKNOWN";
