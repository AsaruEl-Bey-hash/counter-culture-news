export type YouTubeNewsPreset = {
  name: string;
  slug: string;
  handle: string;
  channelId: string;
  region: string;
  tier: "ACTIVE" | "STANDBY";
};

// Official channel URLs supplied by the newsroom. These presets identify
// sources; RSS activity never implies that a channel is currently live.
export const YOUTUBE_NEWS_PRESETS: YouTubeNewsPreset[] = [
  { name: "Reuters", slug: "youtube-reuters", handle: "Reuters", channelId: "UChqUTb7kYRX8-EiaN3XFrSQ", region: "GLOBAL", tier: "ACTIVE" },
  { name: "Associated Press", slug: "youtube-associated-press", handle: "AssociatedPress", channelId: "UC52X5wxOL_s5yw0dQk7NtgA", region: "GLOBAL", tier: "ACTIVE" },
  { name: "Sky News", slug: "youtube-sky-news", handle: "SkyNews", channelId: "UCoMdktPbSTixAyNGwb-UYkQ", region: "GLOBAL", tier: "ACTIVE" },
  { name: "Al Jazeera English", slug: "youtube-al-jazeera-english", handle: "AlJazeeraEnglish", channelId: "UCNye-wNBqNL5ZzHSJj3l8Bg", region: "GLOBAL", tier: "ACTIVE" },
  { name: "DW News", slug: "youtube-dw-news", handle: "DWNews", channelId: "UCknLrEdhRCp1aegoMqRaCZg", region: "GLOBAL", tier: "ACTIVE" },
  { name: "France 24 English", slug: "youtube-france-24-english", handle: "FRANCE24English", channelId: "UCQfwfsi5VrQ8yKZ-UWmAEFg", region: "GLOBAL", tier: "ACTIVE" },
  { name: "BBC News", slug: "youtube-bbc-news", handle: "BBCNews", channelId: "UC16niRr50-MSBwiO3YDb3RA", region: "GLOBAL", tier: "STANDBY" },
  { name: "CNN", slug: "youtube-cnn", handle: "CNN", channelId: "UCupvZG-5ko_eiXAupbDfxWw", region: "UNITED STATES", tier: "STANDBY" },
  { name: "NBC News", slug: "youtube-nbc-news", handle: "NBCNews", channelId: "UCeY0bbntWzzVIaj2z3QigXg", region: "UNITED STATES", tier: "STANDBY" },
  { name: "ABC News", slug: "youtube-abc-news", handle: "ABCNews", channelId: "UCBi2mrWuNuyYy4gbM6fU18Q", region: "UNITED STATES", tier: "STANDBY" },
];

export function youtubeFeedUrl(preset: YouTubeNewsPreset) {
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${preset.channelId}`;
}

export function youtubeChannelUrl(preset: YouTubeNewsPreset) {
  return `https://www.youtube.com/@${preset.handle}`;
}

export function youtubeLiveUrl(preset: YouTubeNewsPreset) {
  return `https://www.youtube.com/@${preset.handle}/live`;
}
