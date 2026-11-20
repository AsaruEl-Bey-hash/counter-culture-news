/**
 * POST /api/eic/articles/[id]/ai-draft
 *
 * Sends the current article to NYX (editorial director) for an AI revision.
 * Streams the new draft back as SSE, then saves it as a new revision.
 *
 * Body:
 *   instruction?: string  — optional guidance for NYX (e.g. "sharpen the lede")
 *   agentSlug?: string    — override agent (default: "nyx")
 */
import { requireEICApi } from "@/lib/eic/auth";
import { db } from "@/lib/db";
import { streamText } from "ai";
import { selectModel } from "@/lib/ai/router";
import type { AgentSlug } from "@/lib/ai/router";
import { logAdminAction } from "@/lib/eic/audit";
import {
  NYX_SYSTEM_PROMPT,
  GHOST_SYSTEM_PROMPT,
  ECHO_SYSTEM_PROMPT,
  ORACLE_SYSTEM_PROMPT,
} from "@/lib/ai/prompts";

const DRAFT_PROMPTS: Record<string, string> = {
  nyx:    NYX_SYSTEM_PROMPT,
  ghost:  GHOST_SYSTEM_PROMPT,
  echo:   ECHO_SYSTEM_PROMPT,
  oracle: ORACLE_SYSTEM_PROMPT,
};

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireEICApi();
  if (!auth.ok) return auth.response;
  const { ctx } = auth;

  if (!process.env.OPENAI_API_KEY) {
    return new Response(
      JSON.stringify({ error: "OPENAI_API_KEY not configured" }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const { id } = await params;

  const article = await db.article.findFirst({
    where: { id, organizationId: ctx.orgId },
    select: {
      id: true, title: true, subtitle: true, summary: true, body: true,
      status: true, category: true, tags: true, sourceUrls: true,
    },
  });

  if (!article) {
    return new Response(JSON.stringify({ error: "Article not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const body = await req.json().catch(() => ({}));
  const instruction: string = body?.instruction?.trim() ?? "";
  const agentSlug: string = body?.agentSlug ?? "nyx";
  const systemPrompt = DRAFT_PROMPTS[agentSlug] ?? NYX_SYSTEM_PROMPT;

  const userMessage = `You are reviewing and improving the following article draft for REBEL RELAY.

ARTICLE TITLE: ${article.title}
${article.subtitle ? `SUBTITLE: ${article.subtitle}\n` : ""}${article.summary ? `SUMMARY: ${article.summary}\n` : ""}
CURRENT BODY:
---
${article.body}
---

${instruction
  ? `EDITORIAL INSTRUCTION: ${instruction}\n\n`
  : ""}Please produce an improved version of the full article body. Keep the structure, improve clarity, sharpen the reporting, ensure all claims are properly attributed. Output ONLY the improved article body — no preamble, no commentary, no metadata. Start directly with the article content.`;

  await logAdminAction({
    action: "article.ai_revision.accept",
    userId: ctx.userId,
    orgId: ctx.orgId,
    entityType: "Article",
    entityId: article.id,
    entityTitle: article.title,
    detail: { agentSlug, instruction: instruction.slice(0, 200) },
  });

  const model = selectModel({ agentSlug: agentSlug as AgentSlug });
  const encoder = new TextEncoder();
  let fullText = "";

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: Record<string, unknown>) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      }

      try {
        const result = streamText({
          model,
          system: systemPrompt,
          messages: [{ role: "user", content: userMessage }],
          maxTokens: 3000,
        });

        for await (const chunk of result.textStream) {
          fullText += chunk;
          send({ type: "token", text: chunk });
        }

        // Save the AI revision
        const latestRevision = await db.articleRevision.findFirst({
          where: { articleId: id },
          orderBy: { revisionNumber: "desc" },
        });

        await db.articleRevision.create({
          data: {
            articleId: id,
            revisionNumber: (latestRevision?.revisionNumber ?? 0) + 1,
            title: article.title,
            body: fullText,
            summary: article.summary,
            changeNote: instruction
              ? `AI draft (${agentSlug}): ${instruction.slice(0, 100)}`
              : `AI draft by ${agentSlug.toUpperCase()}`,
            isAiGenerated: true,
            createdByAgent: agentSlug,
          },
        });

        send({ type: "done", fullText });
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : "AI draft failed",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
