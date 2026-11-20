import { requireEICApi } from "@/lib/eic/auth";
import { db } from "@/lib/db";
import { streamText } from "ai";
import { selectModel } from "@/lib/ai/router";
import type { AgentSlug } from "@/lib/ai/router";
import { worldMonitor } from "@/lib/ai/tools/worldMonitor";
import { logAdminAction } from "@/lib/eic/audit";
import {
  TERRA_SYSTEM_PROMPT,
  GHOST_SYSTEM_PROMPT,
  ROOT_SYSTEM_PROMPT,
  ECHO_SYSTEM_PROMPT,
  ORACLE_SYSTEM_PROMPT,
  NYX_SYSTEM_PROMPT,
} from "@/lib/ai/prompts";

const PROMPTS: Record<string, string> = {
  terra:  TERRA_SYSTEM_PROMPT,
  ghost:  GHOST_SYSTEM_PROMPT,
  root:   ROOT_SYSTEM_PROMPT,
  echo:   ECHO_SYSTEM_PROMPT,
  oracle: ORACLE_SYSTEM_PROMPT,
  nyx:    NYX_SYSTEM_PROMPT,
};

/**
 * POST /api/eic/meeting
 *
 * Runs a sequential multi-agent meeting: each selected agent responds
 * to the topic in turn, with awareness of previous agents' responses.
 *
 * Body:
 *   topic: string — the briefing topic or question
 *   agents: string[] — ordered list of agent slugs to include
 *
 * Response: Server-Sent Events stream
 * Event types:
 *   { type: "agent_start", agent: string }
 *   { type: "token", agent: string, text: string }
 *   { type: "agent_done", agent: string, fullText: string }
 *   { type: "meeting_done" }
 *   { type: "error", message: string }
 */
export async function POST(req: Request) {
  const auth = await requireEICApi();
  if (!auth.ok) return auth.response;
  const { ctx } = auth;

  if (!process.env.OPENAI_API_KEY) {
    return new Response(
      JSON.stringify({ error: "OPENAI_API_KEY not configured" }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const body = await req.json().catch(() => null);
  const topic: string = body?.topic?.trim() ?? "";
  const agentSlugs: string[] = Array.isArray(body?.agents) ? body.agents : [];

  if (!topic) {
    return new Response(JSON.stringify({ error: "topic is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!agentSlugs.length) {
    return new Response(JSON.stringify({ error: "at least one agent required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Resolve agents from DB
  const agents = await db.agent.findMany({
    where: {
      organizationId: ctx.orgId,
      slug: { in: agentSlugs },
      isActive: true,
    },
    select: { id: true, name: true, slug: true },
  });

  // Preserve caller-specified ordering
  const orderedAgents = agentSlugs
    .map((slug) => agents.find((a) => a.slug === slug))
    .filter(Boolean) as typeof agents;

  if (!orderedAgents.length) {
    return new Response(JSON.stringify({ error: "No active agents found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Log the meeting start
  await logAdminAction({
    action: "meeting.create",
    userId: ctx.userId,
    orgId: ctx.orgId,
    entityTitle: topic.slice(0, 100),
    detail: { agentCount: orderedAgents.length, agents: orderedAgents.map((a) => a.slug) },
  });

  // Build the SSE stream
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: Record<string, unknown>) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
        );
      }

      // Collect completed responses to give each subsequent agent context
      const transcript: Array<{ agent: string; text: string }> = [];

      try {
        for (const agent of orderedAgents) {
          send({ type: "agent_start", agent: agent.slug, name: agent.name });

          // Build a context message from previous agents' responses
          const previousContext =
            transcript.length > 0
              ? `\n\n--- BRIEFING SO FAR ---\n${transcript
                  .map((t) => `${t.agent.toUpperCase()}: ${t.text}`)
                  .join("\n\n")}\n--- END BRIEFING ---\n\n`
              : "";

          const userMessage = previousContext
            ? `${previousContext}Continue the intelligence briefing on this topic: ${topic}\n\nAdd your unique perspective. Do not repeat what others have already covered.`
            : `Intelligence briefing topic: ${topic}\n\nProvide your analysis as the first correspondent. Be direct, substantive, and grounded in what you know.`;

          const systemPrompt =
            PROMPTS[agent.slug] ??
            `You are ${agent.name}, a journalist correspondent for REBEL RELAY.`;

          const model = selectModel({ agentSlug: agent.slug as AgentSlug });

          let fullText = "";

          try {
            const result = streamText({
              model,
              system: systemPrompt,
              messages: [{ role: "user", content: userMessage }],
              maxTokens: 600, // keep meeting room responses concise
              tools: { worldMonitor },
              maxSteps: 3,
            });

            // Stream tokens as they arrive
            for await (const chunk of result.textStream) {
              fullText += chunk;
              send({ type: "token", agent: agent.slug, text: chunk });
            }
          } catch (agentErr) {
            const errMsg =
              agentErr instanceof Error ? agentErr.message : "Agent error";
            send({ type: "agent_error", agent: agent.slug, message: errMsg });
            fullText = `[Error: ${errMsg}]`;
          }

          transcript.push({ agent: agent.name, text: fullText });
          send({ type: "agent_done", agent: agent.slug, fullText });
        }

        send({ type: "meeting_done" });
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : "Meeting failed",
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
