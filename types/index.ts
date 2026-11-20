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

export type SourceConnectionType =
  | "RSS"
  | "ATOM"
  | "API"
  | "SCRAPE"
  | "SEARCH"
  | "MANUAL"
  | "GITHUB_RELEASES"
  | "SITEMAP";

export type SourceCategory =
  | "NEWS"
  | "WORLD"
  | "US_POLITICS"
  | "BUSINESS"
  | "ECONOMY"
  | "TECHNOLOGY"
  | "AI"
  | "CYBERSECURITY"
  | "SCIENCE"
  | "RESEARCH"
  | "SOCIAL_MEDIA"
  | "ENTERTAINMENT"
  | "LOCAL"
  | "INTERNATIONAL"
  | "GOVERNMENT"
  | "OFFICIAL_STATEMENTS"
  | "PUBLIC_RECORDS"
  | "INDEPENDENT_MEDIA";

export type SourceStatus =
  | "LIVE"
  | "CONNECTED"
  | "DEGRADED"
  | "DISCONNECTED"
  | "DEMO"
  | "UNAVAILABLE";

export type ModelReleaseType =
  | "NEW_MODEL"
  | "MAJOR_RELEASE"
  | "MODEL_UPDATE"
  | "PREVIEW"
  | "EXPERIMENTAL"
  | "OPEN_WEIGHT_RELEASE"
  | "RESEARCH_MODEL"
  | "API_UPDATE"
  | "PRODUCT_LAUNCH"
  | "BENCHMARK_UPDATE";

export type SourceRole =
  | "PRIMARY"
  | "SECONDARY"
  | "CORROBORATION"
  | "CONTRADICTION"
  | "DUPLICATE";
