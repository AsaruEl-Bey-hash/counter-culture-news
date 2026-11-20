import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ingestAllSources } from "@/lib/feeds/rss-fetcher";

/**
 * GET /api/cron/ingest
 *
 * Triggered by Vercel Cron Jobs (or any scheduler).
 * Protected by CRON_SECRET env var — not by user auth.
 *
 * Add to vercel.json:
 * {
 *   "crons": [{ "path": "/api/cron/ingest", "schedule": "* /15 * * * *" }]
 * }
 */
export async function GET(req: NextRequest) {
  // Verify cron secret (Vercel sets Authorization header automatically)
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Ingest all enabled sources across all organizations
  const organizations = await db.organization.findMany({
    select: { id: true, name: true },
  });

  const summary: Array<{
    org: string;
    totalNew: number;
    totalSkipped: number;
    errors: number;
  }> = [];

  for (const org of organizations) {
    const results = await ingestAllSources(org.id);
    summary.push({
      org: org.name,
      totalNew: results.reduce((s, r) => s + r.newItems, 0),
      totalSkipped: results.reduce((s, r) => s + r.skipped, 0),
      errors: results.filter((r) => !r.success).length,
    });
  }

  return NextResponse.json({ ok: true, ran: new Date().toISOString(), summary });
}
