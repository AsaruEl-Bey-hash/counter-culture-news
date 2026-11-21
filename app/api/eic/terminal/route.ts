import { z } from "zod";
import { db } from "@/lib/db";
import { requireEICApi } from "@/lib/eic/auth";

const CommandSchema = z.object({
  command: z.enum(["relay status", "relay agents", "relay sources", "relay stories"]),
});

export async function POST(req: Request) {
  const authorization = await requireEICApi();
  if (!authorization.ok) return authorization.response;

  const payload = await req.json().catch(() => null);
  const parsed = CommandSchema.safeParse(payload);
  if (!parsed.success) {
    return Response.json({ error: "Unsupported command. Type 'relay help' for available commands." }, { status: 400 });
  }

  const { orgId } = authorization.ctx;
  switch (parsed.data.command) {
    case "relay status": {
      const [agents, sources, connectedSources, publishedStories, drafts, pendingReview] = await Promise.all([
        db.agent.count({ where: { organizationId: orgId, isActive: true } }),
        db.source.count({ where: { organizationId: orgId } }),
        db.source.count({ where: { organizationId: orgId, isEnabled: true, status: { in: ["LIVE", "CONNECTED"] } } }),
        db.article.count({ where: { organizationId: orgId, status: "PUBLISHED" } }),
        db.article.count({ where: { organizationId: orgId, status: "DRAFT" } }),
        db.evidenceItem.count({ where: { organizationId: orgId, humanReviewRequired: true, humanReviewedAt: null } }),
      ]);
      return Response.json({ output: [
        "COUNTER CULTURE NEWSROOM STATUS",
        `Active agents: ${agents}`,
        `Connected sources: ${connectedSources}/${sources}`,
        `Published stories: ${publishedStories}`,
        `Drafts: ${drafts}`,
        `Evidence awaiting human review: ${pendingReview}`,
      ].join("\n") });
    }
    case "relay agents": {
      const agents = await db.agent.findMany({
        where: { organizationId: orgId }, orderBy: { name: "asc" },
        select: { name: true, slug: true, isActive: true, role: true },
      });
      return Response.json({ output: agents.length
        ? ["NEWSROOM AGENTS", ...agents.map((agent) => `${agent.isActive ? "ACTIVE" : "PAUSED"}  ${agent.name} (${agent.slug}) — ${agent.role}`)].join("\n")
        : "No agents are configured for this newsroom." });
    }
    case "relay sources": {
      const sources = await db.source.findMany({
        where: { organizationId: orgId }, orderBy: [{ isEnabled: "desc" }, { name: "asc" }], take: 40,
        select: { name: true, status: true, isEnabled: true, lastFetchedAt: true, consecutiveErrors: true },
      });
      return Response.json({ output: sources.length
        ? ["SOURCE REGISTRY (up to 40)", ...sources.map((source) => {
            const lastFetched = source.lastFetchedAt ? ` · last fetched ${source.lastFetchedAt.toISOString()}` : " · never fetched";
            const errors = source.consecutiveErrors ? ` · ${source.consecutiveErrors} consecutive errors` : "";
            return `${source.isEnabled ? "ENABLED" : "DISABLED"}  ${source.name} — ${source.status}${lastFetched}${errors}`;
          })].join("\n")
        : "No sources are configured for this newsroom." });
    }
    case "relay stories": {
      const stories = await db.article.findMany({
        where: { organizationId: orgId }, orderBy: { updatedAt: "desc" }, take: 12,
        select: { title: true, status: true, updatedAt: true },
      });
      return Response.json({ output: stories.length
        ? ["RECENT STORY ACTIVITY (up to 12)", ...stories.map((story) => `${story.status.padEnd(12)} ${story.title} — updated ${story.updatedAt.toISOString()}`)].join("\n")
        : "No stories are in the newsroom yet." });
    }
  }
}
