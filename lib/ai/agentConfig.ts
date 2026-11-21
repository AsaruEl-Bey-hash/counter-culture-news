/**
 * lib/ai/agentConfig.ts
 *
 * Centralized agent configuration including visual identity, voice, and metadata.
 *
 * IMAGE PATHS: Swap portrait images here without touching any UI code.
 * Images live in /public/agents/{slug}/portrait.{jpg|png|webp}
 *
 * OWNER NOTE: Portrait images are configurable — user will provide reference
 * images for final portraits. Use placeholder emoji until then.
 */

export interface AgentConfig {
  slug: string;
  name: string;
  codename: string;
  role: string;
  description: string;
  /** Path relative to /public — swap to update portraits without rebuild */
  portrait: string | null;
  /** Fallback initials if portrait is null */
  initials: string;
  /** Tailwind accent colors for status rings, borders, glows */
  accent: {
    ring: string;        // e.g. "ring-emerald-500"
    border: string;      // e.g. "border-emerald-500"
    text: string;        // e.g. "text-emerald-400"
    bg: string;          // e.g. "bg-emerald-950/30"
    glow: string;        // e.g. "shadow-emerald-500/30"
  };
  /** ElevenLabs voice ID — set after voice approval */
  voiceId: string | null;
  /** Display name and delivery traits for the configured voice profile */
  voiceName: string | null;
  voiceCharacter: string;
  /** Short descriptor shown in meeting room intro */
  specialty: string;
}

export const AGENTS: AgentConfig[] = [
  {
    slug: "terra",
    name: "TERRA",
    codename: "Ground Truth",
    role: "Field Reporter & Community Correspondent",
    description:
      "Brings local reporting, community voices, and ground-level context into the newsroom. TERRA distinguishes what people experience from what the evidence can confirm.",
    portrait: null, // Set to "/agents/terra/portrait.webp" when image is ready
    initials: "TR",
    accent: {
      ring:   "ring-emerald-500",
      border: "border-emerald-500",
      text:   "text-emerald-400",
      bg:     "bg-emerald-950/30",
      glow:   "shadow-emerald-500/30",
    },
    voiceId: "EXAVITQu4vr4xnSDxMaL", // Sarah — Mature, Reassuring, Confident (American female)
    voiceName: "Sarah",
    voiceCharacter: "Mature, reassuring, and confident · American English",
    specialty: "Field & Community Reporting",
  },
  {
    slug: "ghost",
    name: "GHOST",
    codename: "Shadow Signal",
    role: "Investigative Journalist & Accountability Reporter",
    description:
      "Follows records, money, and institutional decisions to build documented accountability investigations. GHOST labels leads and hypotheses until evidence supports them.",
    portrait: null, // Set to "/agents/ghost/portrait.webp" when image is ready
    initials: "GH",
    accent: {
      ring:   "ring-slate-400",
      border: "border-slate-400",
      text:   "text-slate-300",
      bg:     "bg-slate-900/50",
      glow:   "shadow-slate-400/20",
    },
    voiceId: "JBFqnCBsd6RMkjVDRZzb", // George — Warm, Captivating Storyteller (British male)
    voiceName: "George",
    voiceCharacter: "Warm, captivating storyteller · British English",
    specialty: "Investigations & Accountability",
  },
  {
    slug: "root",
    name: "ROOT",
    codename: "Grassroots",
    role: "Cybersecurity Analyst & Technology Correspondent",
    description:
      "Tracks cyber incidents, vulnerabilities, digital threats, and technology infrastructure. ROOT separates confirmed advisories from researcher claims and speculation.",
    portrait: null, // Set to "/agents/root/portrait.webp" when image is ready
    initials: "RT",
    accent: {
      ring:   "ring-amber-500",
      border: "border-amber-500",
      text:   "text-amber-400",
      bg:     "bg-amber-950/30",
      glow:   "shadow-amber-500/30",
    },
    voiceId: "N2lVS1w4EtoT3dr4eOWO", // Callum — Husky Trickster (American male)
    voiceName: "Callum",
    voiceCharacter: "Husky, lightly playful, and distinctive · American English",
    specialty: "Cybersecurity & Technology",
  },
  {
    slug: "echo",
    name: "ECHO",
    codename: "Signal Verify",
    role: "Verification & Media Analysis Specialist",
    description:
      "Runs the 15-stage Reality Check pipeline. Cross-references claims against sources, assesses source tiers, identifies corroboration and contradiction patterns.",
    portrait: null, // Set to "/agents/echo/portrait.webp" when image is ready
    initials: "EC",
    accent: {
      ring:   "ring-cyan-500",
      border: "border-cyan-500",
      text:   "text-cyan-400",
      bg:     "bg-cyan-950/30",
      glow:   "shadow-cyan-500/30",
    },
    voiceId: "XrExE9yKIg1WjnnlVkGX", // Matilda — Knowledgeable, Professional (American female)
    voiceName: "Matilda",
    voiceCharacter: "Knowledgeable and professional · American English",
    specialty: "Verification & Fact-Check",
  },
  {
    slug: "oracle",
    name: "ORACLE",
    codename: "Pattern Mind",
    role: "Research & Context Analyst",
    description:
      "Brings historical context, research, trend analysis, and clearly labeled scenarios to current reporting. ORACLE distinguishes documented history from interpretation.",
    portrait: null, // Set to "/agents/oracle/portrait.webp" when image is ready
    initials: "OR",
    accent: {
      ring:   "ring-violet-500",
      border: "border-violet-500",
      text:   "text-violet-400",
      bg:     "bg-violet-950/30",
      glow:   "shadow-violet-500/30",
    },
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian — Deep, Resonant and Comforting (American male)
    voiceName: "Brian",
    voiceCharacter: "Deep, resonant, and comforting · American English",
    specialty: "Research & Context",
  },
  {
    slug: "nyx",
    name: "NYX",
    codename: "Night Wire",
    role: "Editorial Director",
    description:
      "Coordinates editorial priorities and challenges unsupported conclusions. NYX reviews agent findings; the human Editor-in-Chief retains final authority.",
    portrait: null, // Set to "/agents/nyx/portrait.webp" when image is ready
    initials: "NX",
    accent: {
      ring:   "ring-pink-500",
      border: "border-pink-500",
      text:   "text-pink-400",
      bg:     "bg-pink-950/30",
      glow:   "shadow-pink-500/30",
    },
    voiceId: "pFZP5JQG7iQjIQuC4Bku", // Lily — Velvety Actress (British female)
    voiceName: "Lily",
    voiceCharacter: "Velvety and expressive · British English",
    specialty: "Editorial Direction",
  },
];

/** Look up a single agent config by slug */
export function getAgentConfig(slug: string): AgentConfig | undefined {
  return AGENTS.find((a) => a.slug === slug);
}

/** All agent slugs */
export const AGENT_SLUGS = AGENTS.map((a) => a.slug);
