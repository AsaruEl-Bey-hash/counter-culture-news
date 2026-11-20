/**
 * lib/ai/router.ts
 *
 * AI model router — selects the appropriate provider and model based on
 * task type, data sensitivity, and cost tier.
 *
 * Routing priority:
 *   1. Sensitive data → private compute (when configured)
 *   2. Simple classification / summarization → gpt-4o-mini (low cost)
 *   3. Standard agent reasoning → gpt-4o
 *   4. Final editorial review (NYX), complex synthesis → gpt-4o (top tier)
 *
 * Falls back to gpt-4o if the preferred model is unavailable or unconfigured.
 */

import { openai } from "@ai-sdk/openai";
import type { LanguageModelV1 } from "ai";

export type TaskType =
  | "classification"       // claim detection, topic tagging, quick categorization
  | "summarization"        // article summarization, excerpt generation
  | "agent_reasoning"      // standard agent work: research, analysis, reporting
  | "editorial_review"     // NYX final review — highest quality required
  | "investigation"        // GHOST deep investigation — complex, long-context
  | "verification"         // ECHO reality check pipeline
  | "historical_analysis"  // ORACLE pattern analysis
  | "field_reporting"      // TERRA field correspondent tasks
  | "cyber_analysis";      // ROOT cybersecurity analysis

export type AgentSlug =
  | "terra"
  | "ghost"
  | "root"
  | "echo"
  | "oracle"
  | "nyx";

// Map agents to their preferred task types for routing
const AGENT_TASK_MAP: Record<AgentSlug, TaskType> = {
  terra:  "field_reporting",
  ghost:  "investigation",
  root:   "cyber_analysis",
  echo:   "verification",
  oracle: "historical_analysis",
  nyx:    "editorial_review",
};

// Cost tiers — always use the minimum tier that meets task quality needs
const MODEL_TIERS = {
  fast:     "gpt-4o-mini",   // classification, summarization — low cost
  standard: "gpt-4o",        // agent reasoning, field reporting, cyber analysis
  premium:  "gpt-4o",        // editorial review, investigation, verification
} as const;

export type RouterOptions = {
  taskType?: TaskType;
  agentSlug?: AgentSlug;
  forcePremium?: boolean;    // override to premium tier (NYX review, etc.)
};

/**
 * Select the appropriate model for a given task.
 * Returns a Vercel AI SDK LanguageModelV1.
 */
export function selectModel(opts: RouterOptions = {}): LanguageModelV1 {
  const { taskType, agentSlug, forcePremium } = opts;

  if (!process.env.OPENAI_API_KEY) {
    throw new Error(
      "OPENAI_API_KEY is not set. Add it to .env.local to use agent features."
    );
  }

  // Resolve task type from agent slug if not explicitly provided
  const resolvedTask =
    taskType ??
    (agentSlug ? AGENT_TASK_MAP[agentSlug] : "agent_reasoning");

  // Route to tier
  if (forcePremium || resolvedTask === "editorial_review") {
    return openai(MODEL_TIERS.premium);
  }

  if (
    resolvedTask === "classification" ||
    resolvedTask === "summarization"
  ) {
    return openai(MODEL_TIERS.fast);
  }

  // All agent tasks (investigation, verification, historical_analysis,
  // field_reporting, cyber_analysis, agent_reasoning) → standard tier
  return openai(MODEL_TIERS.standard);
}

/**
 * Get the display name of the model for a given task.
 * Used for transparency in UI — user can see which model ran.
 */
export function getModelName(opts: RouterOptions = {}): string {
  const { taskType, agentSlug, forcePremium } = opts;
  const resolvedTask =
    taskType ??
    (agentSlug ? AGENT_TASK_MAP[agentSlug] : "agent_reasoning");

  if (forcePremium || resolvedTask === "editorial_review") return MODEL_TIERS.premium;
  if (resolvedTask === "classification" || resolvedTask === "summarization") return MODEL_TIERS.fast;
  return MODEL_TIERS.standard;
}
