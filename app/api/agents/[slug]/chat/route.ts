import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getActiveMembership } from "@/lib/org";
import { streamText } from "ai";
import { selectModel, getModelName } from "@/lib/ai/router";
import type { AgentSlug } from "@/lib/ai/router";
import { worldMonitor } from "@/lib/ai/tools/worldMonitor";
import { R3ALITY_CHECK_TEAM_PROMPT } from "@/lib/ai/prompts";

// POST /api/agents/[slug]/chat
// Streams a response from the agent using its system prompt and the AI SDK.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { slug } = await params;

  const membership = await getActiveMembership(session.user.id);
  if (!membership)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const agent = await db.agent.findFirst({
    where: {
      slug,
      organizationId: membership.organizationId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      systemPrompt: true,
    },
  });
  if (!agent)
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      {
        error:
          "OPENAI_API_KEY is not configured. Add it to .env.local to use agent features.",
      },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const messages: Array<{ role: "user" | "assistant"; content: string }> =
    body?.messages ?? [];

  if (!messages.length || !messages[messages.length - 1]?.content?.trim()) {
    return NextResponse.json({ error: "No message provided" }, { status: 400 });
  }

  // Select model via router
  const model = selectModel({ agentSlug: agent.slug as AgentSlug });
  const modelName = getModelName({ agentSlug: agent.slug as AgentSlug });

  // Create an AgentRun record for history
  const run = await db.agentRun.create({
    data: {
      agentId: agent.id,
      status: "RUNNING",
    },
  });

  // Log the user message
  await db.runMessage.create({
    data: {
      runId: run.id,
      role: "USER",
      content: messages[messages.length - 1].content,
    },
  });

  try {
    const result = streamText({
      model,
      system: `${agent.systemPrompt}\n\n${R3ALITY_CHECK_TEAM_PROMPT}`,
      messages,
      maxTokens: 2048,
      tools: {
        worldMonitor,
      },
      maxSteps: 5, // allow tool call → response in a single stream
      onFinish: async ({ text }) => {
        // Log assistant response and mark run complete
        await db.runMessage.create({
          data: {
            runId: run.id,
            role: "ASSISTANT",
            content: text,
          },
        });
        await db.agentRun.update({
          where: { id: run.id },
          data: { status: "COMPLETED", completedAt: new Date() },
        });
      },
    });

    // Return streaming response with metadata headers
    const response = result.toDataStreamResponse();
    response.headers.set("X-Agent-Name", agent.name);
    response.headers.set("X-Agent-Slug", agent.slug);
    response.headers.set("X-Model", modelName);
    response.headers.set("X-Run-Id", run.id);
    return response;
  } catch (err) {
    await db.agentRun.update({
      where: { id: run.id },
      data: {
        status: "FAILED",
        completedAt: new Date(),
        errorMessage:
          err instanceof Error ? err.message : "Unknown error",
      },
    });
    throw err;
  }
}
