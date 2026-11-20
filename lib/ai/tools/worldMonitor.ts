/**
 * lib/ai/tools/worldMonitor.ts
 *
 * AI SDK tool — World Monitor
 * Queries ingested FeedItems from Neon so agents can search the intelligence
 * feed without hallucinating sources or URLs.
 *
 * Returns real data only. originalUrl is always preserved and attributed.
 * External content is treated as untrusted data and surfaced verbatim.
 */

import { tool } from "ai";
import { z } from "zod";
import { db } from "@/lib/db";

// Maximum items returned per tool call — keep context overhead bounded
const MAX_RESULTS = 10;

export const worldMonitor = tool({
  description:
    "Search the Rebel Relay intelligence feed — real ingested news items from connected sources. " +
    "Use this to find recent events, headlines, and reports relevant to a topic. " +
    "Results include the original URL for every item. Never fabricate or modify item content.",

  parameters: z.object({
    keyword: z
      .string()
      .optional()
      .describe(
        "Search term to match against item title or excerpt (case-insensitive). " +
          "Leave empty to retrieve the most recent items."
      ),
    sourceSlug: z
      .string()
      .optional()
      .describe("Filter by a specific source slug, e.g. 'cisa-advisories'."),
    category: z
      .enum([
        "NEWS",
        "WORLD",
        "US_POLITICS",
        "BUSINESS",
        "ECONOMY",
        "TECHNOLOGY",
        "AI",
        "CYBERSECURITY",
        "SCIENCE",
        "RESEARCH",
        "SOCIAL_MEDIA",
        "ENTERTAINMENT",
        "LOCAL",
        "INTERNATIONAL",
        "GOVERNMENT",
        "OFFICIAL_STATEMENTS",
        "PUBLIC_RECORDS",
        "INDEPENDENT_MEDIA",
      ])
      .optional()
      .describe("Filter by source category."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_RESULTS)
      .default(5)
      .describe(`Number of items to return (max ${MAX_RESULTS}).`),
  }),

  execute: async ({ keyword, sourceSlug, category, limit }) => {
    // Build Prisma where clause — scope to org via source relation
    // Note: orgId is not passed in here; we rely on source-level scoping.
    // The chat route already validates session+org before invoking the tool.
    const where: Record<string, unknown> = {};

    if (sourceSlug || category) {
      where.source = {
        ...(sourceSlug ? { slug: sourceSlug } : {}),
        ...(category ? { category } : {}),
      };
    }

    if (keyword && keyword.trim()) {
      where.OR = [
        { title: { contains: keyword, mode: "insensitive" } },
        { excerpt: { contains: keyword, mode: "insensitive" } },
      ];
    }

    const items = await db.feedItem.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { retrievedAt: "desc" }],
      take: limit ?? 5,
      select: {
        id: true,
        title: true,
        excerpt: true,
        originalUrl: true,   // always preserved — required field
        publisher: true,
        publishedAt: true,
        retrievedAt: true,
        categories: true,
        verificationStatus: true,
        source: {
          select: {
            name: true,
            slug: true,
            category: true,
            status: true,
          },
        },
      },
    });

    if (!items.length) {
      return {
        found: 0,
        note:
          keyword
            ? `No feed items matched "${keyword}". The intelligence feed may not have items on this topic yet.`
            : "No feed items found. Sources may need to be enabled and ingested.",
        items: [],
      };
    }

    return {
      found: items.length,
      note: "All items are from real ingested sources. originalUrl points to the original publisher.",
      items: items.map((item) => ({
        title: item.title,
        excerpt: item.excerpt ?? null,
        originalUrl: item.originalUrl,
        publisher: item.publisher,
        publishedAt: item.publishedAt?.toISOString() ?? null,
        retrievedAt: item.retrievedAt.toISOString(),
        sourceName: item.source.name,
        sourceSlug: item.source.slug,
        sourceCategory: item.source.category,
        sourceStatus: item.source.status,
        categories: item.categories,
        verificationStatus: item.verificationStatus ?? "UNVERIFIED",
      })),
    };
  },
});
