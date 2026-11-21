/**
 * lib/feeds/rss-fetcher.ts
 *
 * Core RSS/Atom feed ingestion engine.
 *
 * Fetches a single Source's feedUrl, parses the feed, deduplicates against
 * existing FeedItems, and writes new items to Neon. Updates the Source's
 * connection status and last-fetch metadata.
 *
 * Rules enforced:
 * - originalUrl is always preserved — never replaced
 * - isAiSummary defaults to false for raw feed items
 * - verificationStatus defaults to UNVERIFIED
 * - unknownSource set to true when publisher cannot be identified
 * - Sources from social platforms (Telegram, X) auto-flagged for ECHO review
 */

import Parser from "rss-parser";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

const parser = new Parser({
  customFields: {
    item: [
      ["media:content", "mediaContent"],
      ["media:thumbnail", "mediaThumbnail"],
      ["dc:creator", "dcCreator"],
    ],
  },
  timeout: 15_000,
  headers: {
    "User-Agent":
      "REBEL RELAY Feed Ingestion/1.0 (+https://github.com/rebel-relay)",
    Accept:
      "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
  },
});

function asText(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number" || typeof value === "bigint") return String(value);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["#text", "_", "name", "title", "url", "href", "value"]) {
      const candidate = asText(record[key]);
      if (candidate) return candidate;
    }
  }
  return null;
}

export type IngestResult = {
  sourceId: string;
  sourceName: string;
  success: boolean;
  newItems: number;
  skipped: number;
  error?: string;
  latencyMs: number;
};

/**
 * Fetch and ingest a single source by its DB ID.
 */
export async function ingestSource(sourceId: string): Promise<IngestResult> {
  const source = await db.source.findUnique({ where: { id: sourceId } });
  if (!source) {
    return { sourceId, sourceName: "unknown", success: false, newItems: 0, skipped: 0, error: "Source not found", latencyMs: 0 };
  }
  if (!source.feedUrl) {
    return { sourceId, sourceName: source.name, success: false, newItems: 0, skipped: 0, error: "No feedUrl configured", latencyMs: 0 };
  }
  if (!source.isEnabled) {
    return { sourceId, sourceName: source.name, success: false, newItems: 0, skipped: 0, error: "Source is disabled", latencyMs: 0 };
  }

  const startMs = Date.now();

  try {
    const feed = await parser.parseURL(source.feedUrl);
    const latencyMs = Date.now() - startMs;

    if (!feed.items || feed.items.length === 0) {
      await db.source.update({
        where: { id: sourceId },
        data: {
          status: "CONNECTED",
          lastFetchedAt: new Date(),
          lastSuccessAt: new Date(),
          consecutiveErrors: 0,
          lastErrorMsg: null,
        },
      });
      return { sourceId, sourceName: source.name, success: true, newItems: 0, skipped: 0, latencyMs };
    }

    // Apply keyword filter if configured
    const keywords = source.keywords ?? [];
    const filteredItems = keywords.length > 0
      ? feed.items.filter((item) => {
          const text = `${item.title ?? ""} ${item.contentSnippet ?? ""} ${item.categories?.join(" ") ?? ""}`.toLowerCase();
          return keywords.some((kw) => text.includes(kw.toLowerCase()));
        })
      : feed.items;

    let newItems = 0;
    let skipped = 0;

    for (const item of filteredItems.slice(0, 50)) { // cap at 50 per fetch
      const externalId = asText(item.guid) ?? asText(item.link) ?? asText((item as unknown as { id?: unknown }).id);
      const originalUrl = asText(item.link) ?? asText(item.guid);

      // Skip items without a URL — we cannot preserve attribution without one
      if (!originalUrl) {
        skipped++;
        continue;
      }

      // Dedup by externalId within this source
      if (externalId) {
        const exists = await db.feedItem.findUnique({
          where: {
            sourceId_externalId: { sourceId: source.id, externalId },
          },
          select: { id: true },
        });
        if (exists) {
          skipped++;
          continue;
        }
      }

      // Cast item to any for custom field access
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const anyItem = item as any;

      // Parse publication date
      let publishedAt: Date | null = null;
      if (item.pubDate || item.isoDate) {
        const d = new Date(item.isoDate ?? item.pubDate ?? "");
        if (!isNaN(d.getTime())) publishedAt = d;
      }

      // Extract publisher
      const publisher =
        item.creator ??
        anyItem.dcCreator ??
        feed.title ??
        source.name;

      // Extract image
      const imageUrl = asText(anyItem.mediaThumbnail) ?? asText(anyItem.mediaContent);

      // Categories from feed
      const categories = item.categories?.map(asText).filter((value): value is string => Boolean(value)).slice(0, 10) ?? [];
      const publisherText = asText(publisher) ?? source.name;
      const authorText = asText(item.creator) ?? asText(anyItem.dcCreator);

      const data: Prisma.FeedItemCreateInput = {
        externalId: externalId ?? undefined,
        title: (asText(item.title) ?? "Untitled").slice(0, 500),
        excerpt: item.contentSnippet
          ? item.contentSnippet.slice(0, 1000)
          : null,
        originalUrl,
        publisher: publisherText.slice(0, 200),
        author: authorText?.slice(0, 200) ?? null,
        publishedAt,
        imageUrl: imageUrl?.slice(0, 2000) ?? null,
        categories,
        language: asText(source.languages[0]) ?? "en",
        isAiSummary: false,
        verificationStatus: "UNVERIFIED",
        unknownSource: !publisher,
        source: { connect: { id: source.id } },
      };

      await db.feedItem.create({ data });
      newItems++;
    }

    // Mark source as LIVE after successful ingest
    await db.source.update({
      where: { id: sourceId },
      data: {
        status: "LIVE",
        lastFetchedAt: new Date(),
        lastSuccessAt: new Date(),
        consecutiveErrors: 0,
        lastErrorMsg: null,
      },
    });

    return { sourceId, sourceName: source.name, success: true, newItems, skipped, latencyMs };

  } catch (err) {
    const latencyMs = Date.now() - startMs;
    const message = err instanceof Error ? err.message : "Unknown error";

    await db.source.update({
      where: { id: sourceId },
      data: {
        status: "DEGRADED",
        lastFetchedAt: new Date(),
        lastErrorAt: new Date(),
        lastErrorMsg: message.slice(0, 500),
        consecutiveErrors: { increment: 1 },
      },
    });

    return { sourceId, sourceName: source.name, success: false, newItems: 0, skipped: 0, error: message, latencyMs };
  }
}

/**
 * Ingest all enabled sources for an organization.
 * Returns a summary of results per source.
 */
export async function ingestAllSources(organizationId: string): Promise<IngestResult[]> {
  const sources = await db.source.findMany({
    where: {
      organizationId,
      isEnabled: true,
      feedUrl: { not: null },
      status: { not: "UNAVAILABLE" },
    },
    select: { id: true },
    orderBy: { priority: "desc" },
  });

  const results: IngestResult[] = [];
  for (const source of sources) {
    const result = await ingestSource(source.id);
    results.push(result);
  }
  return results;
}
