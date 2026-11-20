/**
 * scripts/test-ingest.ts
 * Quick smoke-test for the RSS ingestion engine.
 * Run: DATABASE_URL="..." npx ts-node --compiler-options '{"module":"CommonJS","moduleResolution":"node","esModuleInterop":true,"paths":{}}' scripts/test-ingest.ts
 */
import Parser from "rss-parser";
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

const URL = process.env.DATABASE_URL!;
const adapter = new PrismaNeon({ connectionString: URL });
const db = new PrismaClient({ adapter });

const parser = new Parser({
  timeout: 15_000,
  headers: { "User-Agent": "REBEL RELAY Test/1.0", Accept: "*/*" },
});

async function main() {
  // Test CISA RSS feed
  const cisaUrl = "https://www.cisa.gov/cybersecurity-advisories/all.xml";
  console.log("Fetching:", cisaUrl);
  const start = Date.now();

  try {
    const feed = await parser.parseURL(cisaUrl);
    const latency = Date.now() - start;
    console.log(`✓ Success in ${latency}ms`);
    console.log(`  Feed title: ${feed.title}`);
    console.log(`  Items: ${feed.items.length}`);
    if (feed.items[0]) {
      console.log(`  First item: ${feed.items[0].title}`);
      console.log(`  Link: ${feed.items[0].link}`);
    }

    // Write first 3 items to DB (CISA source must exist)
    const source = await db.source.findFirst({ where: { slug: "cisa-advisories" } });
    if (!source) { console.log("  CISA source not found in DB — seed first"); return; }

    let written = 0;
    for (const item of feed.items.slice(0, 3)) {
      const externalId = item.guid ?? item.link ?? null;
      const originalUrl = item.link ?? item.guid ?? null;
      if (!originalUrl) continue;
      try {
        await db.feedItem.upsert({
          where: { sourceId_externalId: { sourceId: source.id, externalId: externalId ?? originalUrl } },
          update: {},
          create: {
            externalId: externalId ?? undefined,
            title: (item.title ?? "Untitled").slice(0, 500),
            excerpt: item.contentSnippet?.slice(0, 1000) ?? null,
            originalUrl,
            publisher: "CISA",
            publishedAt: item.isoDate ? new Date(item.isoDate) : null,
            categories: item.categories ?? [],
            isAiSummary: false,
            verificationStatus: "UNVERIFIED",
            sourceId: source.id,
          },
        });
        written++;
      } catch { /* skip dupes */ }
    }
    console.log(`  Wrote ${written} items to Neon`);

    // Verify count
    const count = await db.feedItem.count({ where: { sourceId: source.id } });
    console.log(`  Total CISA feed items in DB: ${count}`);
  } catch (err) {
    console.error("✗ Failed:", err instanceof Error ? err.message : err);
  } finally {
    await db.$disconnect();
  }
}

main();
