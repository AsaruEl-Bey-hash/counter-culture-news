import { NextResponse } from "next/server";
import { YOUTUBE_NEWS_PRESETS, youtubeLiveUrl } from "@/lib/youtube-news-presets";

export const revalidate = 120;

type LiveState = "LIVE" | "OFFLINE" | "UNKNOWN";

async function inspectPreset(preset: (typeof YOUTUBE_NEWS_PRESETS)[number]) {
  try {
    const response = await fetch(youtubeLiveUrl(preset), {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; CounterCultureNews/1.0)" },
      next: { revalidate: 120 },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { slug: preset.slug, status: "UNKNOWN" as LiveState, videoId: null };

    const finalUrl = new URL(response.url);
    const html = await response.text();
    if (/consent\.youtube\.com|captcha|unusual traffic|temporarily blocked/i.test(html)) {
      return { slug: preset.slug, status: "UNKNOWN" as LiveState, videoId: null };
    }

    const directId = finalUrl.pathname === "/watch" ? finalUrl.searchParams.get("v") : null;
    const isLiveNow = /"isLiveNow"\s*:\s*true/.test(html);
    let pageId: string | null = null;
    if (isLiveNow) {
      const marker = html.search(/"isLiveNow"\s*:\s*true/);
      const window = html.slice(Math.max(0, marker - 6000), marker + 6000);
      pageId = window.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/)?.[1] ?? null;
    }
    const videoId = directId ?? pageId;
    if (isLiveNow && videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return { slug: preset.slug, status: "LIVE" as LiveState, videoId };
    }
    return { slug: preset.slug, status: "OFFLINE" as LiveState, videoId: null };
  } catch {
    return { slug: preset.slug, status: "UNKNOWN" as LiveState, videoId: null };
  }
}

export async function GET() {
  const results = await Promise.all(YOUTUBE_NEWS_PRESETS.map(inspectPreset));
  return NextResponse.json({ checkedAt: new Date().toISOString(), channels: results }, {
    headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" },
  });
}
