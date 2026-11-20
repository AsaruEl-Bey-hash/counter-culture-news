/**
 * Source Tier System — derived from World Monitor's editorial credibility model.
 *
 * Tier 1 — Wire services, official government/international bodies
 * Tier 2 — Major established outlets, credible specialist publications
 * Tier 3 — Think tanks, regional specialists, credible independent media
 * Tier 4 — Aggregators, blogs, unreviewed sources
 *
 * Used by the Reality Check pipeline to auto-score EvidenceSource credibility
 * and surface corroboration warnings (single-source, tier-4-only).
 */

export type SourceTier = 1 | 2 | 3 | 4;

export interface TierInfo {
  tier: SourceTier;
  label: string;
  description: string;
  color: string;
  bg: string;
}

export const TIER_INFO: Record<SourceTier, TierInfo> = {
  1: {
    tier: 1,
    label: "T1",
    description: "Wire service or official body",
    color: "text-green-400",
    bg: "bg-green-950/50 border-green-700/40",
  },
  2: {
    tier: 2,
    label: "T2",
    description: "Major established outlet",
    color: "text-blue-400",
    bg: "bg-blue-950/50 border-blue-700/40",
  },
  3: {
    tier: 3,
    label: "T3",
    description: "Specialist or regional publication",
    color: "text-yellow-400",
    bg: "bg-yellow-950/50 border-yellow-700/40",
  },
  4: {
    tier: 4,
    label: "T4",
    description: "Aggregator, blog, or unreviewed",
    color: "text-gray-500",
    bg: "bg-gray-800/50 border-gray-700/40",
  },
};

/**
 * Publisher → Tier lookup.
 * Names are matched case-insensitively against this table.
 * Sources not found here return null (unreviewed).
 */
const TIER_TABLE: Record<string, SourceTier> = {
  // ── Tier 1: Wire services & official bodies ──────────────────────────────
  "afp": 1, "ap": 1, "ap news": 1, "associated press": 1,
  "reuters": 1, "bloomberg": 1, "bloomberg markets": 1,
  "balkan insight": 1, "armenpress": 1, "azertag": 1, "amna": 1,
  "ansa": 1, "cac": 1, "un": 1, "who": 1, "cisa": 1, "fbi": 1,
  "doj": 1, "cdc": 1, "nist": 1, "white house": 1,
  "state department": 1, "department of defense": 1,
  "european commission": 1, "nato": 1, "interpol": 1,

  // ── Tier 2: Major established outlets ────────────────────────────────────
  "bbc": 2, "bbc world": 2, "bbc news": 2, "bbc hindi": 2,
  "bbc middle east": 2, "bbc mundo": 2, "bbc persian": 2,
  "bbc russian": 2, "bbc turkce": 2,
  "the new york times": 2, "nyt": 2, "new york times": 2,
  "washington post": 2, "the washington post": 2,
  "the guardian": 2, "guardian": 2,
  "axios": 2, "politico": 2, "the hill": 2,
  "al jazeera": 2, "al jazeera english": 2,
  "abc news": 2, "cbs news": 2, "nbc news": 2, "cnn": 2,
  "msnbc": 2, "fox news": 2, "npr": 2, "pbs newshour": 2,
  "the atlantic": 2, "the economist": 2,
  "financial times": 2, "ft": 2,
  "wall street journal": 2, "wsj": 2,
  "time": 2, "newsweek": 2, "foreign policy": 2,
  "foreign affairs": 2, "the intercept": 2,
  "propublica": 2, "mother jones": 2,
  "business insider": 2, "forbes": 2, "fast company": 2,
  "wired": 2, "mit technology review": 2, "ieee spectrum": 2,
  "science": 2, "nature": 2, "new scientist": 2,
  "the verge": 2, "ars technica": 2, "techcrunch": 2,
  "arstechnica": 2,
  "bangkok post": 2, "south china morning post": 2, "scmp": 2,
  "haaretz": 2, "jerusalem post": 2,
  "der spiegel": 2, "le monde": 2, "el pais": 2,
  "aftenposten": 2, "nrk": 2,
  "bihus.info": 2, "bellingcat": 3,
  "benedict evans": 2,
  "bulletin of atomic scientists": 2,
  "arms control assn": 2, "arms control association": 2,
  "cb insights": 2, "crunchbase": 2,

  // ── Tier 3: Specialist, regional, think-tanks ─────────────────────────────
  "brookings": 3, "brookings institution": 3,
  "atlantic council": 3, "rand corporation": 3, "rand": 3,
  "council on foreign relations": 3, "cfr": 3,
  "center for strategic and international studies": 3, "csis": 3,
  "wilson center": 3, "carnegie endowment": 3,
  "hoover institution": 3, "aei": 3,
  "center for american progress": 3, "cap": 3,
  "heritage foundation": 3,
  "krebs on security": 3, "krebs": 3,
  "bleeping computer": 3, "bleepingcomputer": 3,
  "dark reading": 3, "threatpost": 3,
  "cyberscoop": 3, "securityweek": 3,
  "mandiant": 3, "crowdstrike": 3,
  "hugging face": 3, "huggingface": 3,
  "arxiv": 3, "arxiv ai": 3,
  "breaking defense": 3, "defense news": 3,
  "janes": 3, "jane's": 3,
  "regional source": 3, "independent media": 3,

  // ── Tier 4: Aggregators, blogs, unreviewed ────────────────────────────────
  "substack": 4, "medium": 4, "wordpress": 4,
  "blogspot": 4, "tumblr": 4,
  "reddit": 4, "hacker news": 4, "hn": 4,
  "twitter": 4, "x": 4, "x.com": 4,
  "facebook": 4, "instagram": 4, "threads": 4,
  "tiktok": 4, "youtube": 4,
  "telegram": 4, "discord": 4,
  "unknown": 4, "unknown source": 4,
  "ai news": 4, "agriculture": 4,
  "boe watch": 4, "boj watch": 4,
};

/**
 * Returns the tier for a publisher name, or null if not in the table.
 * Matching is case-insensitive and trims whitespace.
 */
export function getSourceTier(publisherName: string): SourceTier | null {
  if (!publisherName) return null;
  const key = publisherName.toLowerCase().trim();
  if (key in TIER_TABLE) return TIER_TABLE[key];
  // Partial match — check if any known key is contained in the publisher name
  for (const [tableKey, tier] of Object.entries(TIER_TABLE)) {
    if (key.includes(tableKey) || tableKey.includes(key)) return tier;
  }
  return null;
}

/**
 * Assess corroboration quality across a set of evidence sources.
 */
export type CorroborationState =
  | "corroborated"      // multiple independent publishers, at least one T1/T2
  | "single-publisher"  // only one unique publisher domain
  | "tier4-only"        // only tier-4 sources
  | "not-found"         // no sources at all
  | "insufficient";     // some sources but weak (all T3+ or single)

export interface CorroborationReport {
  state: CorroborationState;
  publisherCount: number;
  highestTier: SourceTier | null;
  lowestTier: SourceTier | null;
  tierBreakdown: Record<SourceTier, number>;
  warning: string | null;
}

export function assessCorroboration(
  sources: Array<{ url: string | null; title: string | null; credibility: string | null }>
): CorroborationReport {
  if (sources.length === 0) {
    return {
      state: "not-found",
      publisherCount: 0,
      highestTier: null,
      lowestTier: null,
      tierBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0 },
      warning: "No evidence sources were found for this claim.",
    };
  }

  const breakdown: Record<SourceTier, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const domains = new Set<string>();

  for (const src of sources) {
    // Extract domain from URL for publisher dedup
    if (src.url) {
      try {
        const domain = new URL(src.url).hostname.replace(/^www\./, "");
        domains.add(domain);
      } catch {
        // malformed URL — count title as publisher
        if (src.title) domains.add(src.title.toLowerCase().slice(0, 40));
      }
    }

    // Try to get tier from credibility string or title
    const lookup = src.credibility ?? src.title ?? "";
    const tier = getSourceTier(lookup);
    if (tier) breakdown[tier]++;
  }

  const publisherCount = Math.max(domains.size, 1);
  const tiers = ([1, 2, 3, 4] as SourceTier[]).filter((t) => breakdown[t] > 0);
  const highestTier = tiers.length > 0 ? (Math.min(...tiers) as SourceTier) : null;
  const lowestTier = tiers.length > 0 ? (Math.max(...tiers) as SourceTier) : null;

  const hasHighQuality = breakdown[1] > 0 || breakdown[2] > 0;
  const onlyTier4 = tiers.length > 0 && tiers.every((t) => t === 4);

  let state: CorroborationState;
  let warning: string | null = null;

  if (publisherCount >= 2 && hasHighQuality) {
    state = "corroborated";
  } else if (onlyTier4) {
    state = "tier4-only";
    warning =
      "All sources are aggregators or unreviewed outlets (Tier 4). No wire service or major outlet has confirmed this claim.";
  } else if (publisherCount === 1) {
    state = "single-publisher";
    warning =
      "Only one publisher is reporting this. Wait for independent corroboration before drawing conclusions.";
  } else {
    state = "insufficient";
    warning =
      "Sources found but corroboration is limited. No Tier 1 or Tier 2 outlet has confirmed this claim.";
  }

  return { state, publisherCount, highestTier, lowestTier, tierBreakdown: breakdown, warning };
}

/** Human-readable tier description for display. */
export function tierDescription(tier: SourceTier | null): string {
  if (!tier) return "Unreviewed source";
  return TIER_INFO[tier].description;
}
