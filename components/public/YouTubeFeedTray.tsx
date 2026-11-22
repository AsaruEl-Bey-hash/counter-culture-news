import Link from "next/link";

type Channel = { name: string; slug: string; url: string; feedUrl: string | null };
type Video = {
  id: string;
  title: string;
  url: string;
  imageUrl: string | null;
  publishedAt: Date | null;
  retrievedAt: Date;
  source: { name: string; slug: string };
};

function youtubeVideoId(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"].includes(url.hostname)) return null;
    const id = url.hostname.endsWith("youtu.be")
      ? url.pathname.split("/").filter(Boolean)[0]
      : url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] ?? null;
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function YouTubeFeedTray({ channels, videos }: { channels: Channel[]; videos: Video[] }) {
  const videoRows = videos.filter((video) => youtubeVideoId(video.url));
  const featured = videoRows[0] ?? null;
  const featuredId = featured ? youtubeVideoId(featured.url) : null;
  const playerUrl = featuredId ? `https://www.youtube-nocookie.com/embed/${featuredId}?rel=0&modestbranding=1` : null;

  return (
    <section className="mt-4 overflow-hidden rounded-xl border border-red-300/20 bg-[#0d141e]" aria-labelledby="youtube-feed-tray-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[linear-gradient(110deg,rgba(161,28,40,.16),rgba(11,18,28,.9)_54%)] px-4 py-3">
        <div>
          <p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-red-300">Broadcast watch · community channels</p>
          <h2 id="youtube-feed-tray-title" className="mt-1 text-sm font-black uppercase tracking-wide text-white">YouTube signal feed</h2>
          <p className="mt-1 text-[10px] text-white/50">Channel videos stay linked to their publisher. Feeds are leads, not verification.</p>
        </div>
        <Link href="/sources#youtube-feed-title" className="rounded border border-red-300/35 bg-red-500/[.08] px-3 py-2 font-mono text-[9px] font-bold uppercase tracking-wide text-red-100 transition hover:bg-red-500/20">＋ Add / manage channels</Link>
      </div>

      <div className="grid gap-px bg-white/10 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,.7fr)]">
        <div className="bg-[#0a1018] p-3 sm:p-4">
          {playerUrl ? (
            <div className="overflow-hidden rounded-lg border border-white/10 bg-black">
              <iframe title={`Latest YouTube video from ${featured?.source.name ?? "a newsroom channel"}`} src={playerUrl} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen className="aspect-video w-full" />
              {featured && <div className="border-t border-white/10 px-3 py-2"><a href={featured.url} target="_blank" rel="noreferrer" className="line-clamp-2 text-xs font-bold leading-5 text-white hover:text-cyan-100">{featured.title}</a><p className="mt-1 font-mono text-[8px] uppercase tracking-wide text-white/40">{featured.source.name} · publisher video</p></div>}
            </div>
          ) : (
            <div className="flex aspect-video flex-col items-center justify-center rounded-lg border border-dashed border-white/15 bg-[radial-gradient(ellipse_at_center,rgba(220,38,38,.1),transparent_65%),#080d14] px-5 text-center">
              <span className="font-mono text-3xl text-red-300">▶</span>
              <p className="mt-2 text-xs font-bold text-white">No YouTube channel is connected yet.</p>
              <p className="mt-1 max-w-sm text-[10px] leading-4 text-white/45">Add a channel RSS feed, test it, and enable it in Source Manager. Its latest video or live stream will surface here.</p>
            </div>
          )}
        </div>

        <div className="bg-[#101720] p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-2"><h3 className="font-mono text-[10px] font-black uppercase tracking-[.14em] text-white">Connected channels</h3><span className="font-mono text-[8px] uppercase text-cyan-200">{channels.length} feeds</span></div>
          {channels.length ? <ul className="divide-y divide-white/10">
            {channels.slice(0, 6).map((channel) => {
              const latest = videoRows.find((video) => video.source.slug === channel.slug);
              return <li key={channel.slug} className="flex items-center justify-between gap-3 py-2 first:pt-1">
                <div className="min-w-0"><p className="truncate text-[10px] font-bold text-white">{channel.name}</p><p className="mt-0.5 font-mono text-[8px] uppercase text-white/40">{latest ? "RSS active · clip loaded" : "RSS active · awaiting video"}</p></div>
                <a href={channel.url} target="_blank" rel="noreferrer" className="shrink-0 font-mono text-[8px] font-bold uppercase text-cyan-200 hover:text-white">Open ↗</a>
              </li>;
            })}
          </ul> : <p className="border-y border-white/10 py-3 text-[10px] leading-4 text-white/45">No active channels. Add one feed now, then add more from Source Manager whenever you need them.</p>}
          <Link href="/sources#youtube-feed-title" className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded border border-dashed border-cyan-200/35 bg-cyan-200/[.03] px-3 text-center font-mono text-[9px] font-bold uppercase tracking-wide text-cyan-100 transition hover:bg-cyan-200/[.08]"><span className="text-base">＋</span> Add another YouTube channel</Link>
        </div>
      </div>
    </section>
  );
}
