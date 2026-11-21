/**
 * lib/ai/agentConfig.ts
 *
 * Single source of truth for agent identity, visual language, and voice.
 *
 * Portraits: place the six newsroom portraits in /public/agents/{slug}.png.
 *
 * Voices: `voiceId` values are real ElevenLabs public-library voices. They can
 * be overridden per agent with ELEVENLABS_VOICE_ID_<SLUG> environment
 * variables without touching code.
 */

export type AgentStatus =
  | "idle"
  | "listening"
  | "thinking"
  | "responding"
  | "speaking"
  | "working"
  | "offline"
  | "error";

export interface AgentVoiceConfig {
  enabled: boolean;
  provider: "elevenlabs";
  /** Human-readable voice name for the Voice Tester. */
  name: string;
  voiceId: string | null;
  modelId: string;
  stability: number;
  similarityBoost: number;
  style: number;
  speed: number;
  outputFormat: string;
}

export interface AgentConfig {
  slug: string;
  name: string;
  codename: string;
  division: string;
  role: string;
  description: string;
  personality: string;
  icon: string;
  portrait: string | null;
  initials: string;
  accent: {
    ring: string;
    border: string;
    text: string;
    bg: string;
    glow: string;
    hex: string;
  };
  voice: AgentVoiceConfig;
  /** Compatibility aliases used by the existing voice and dashboard screens. */
  voiceName: string;
  voiceCharacter: string;
  voiceId: string | null;
  specialty: string;
}

export const AGENT_STATUS_META: Record<
  AgentStatus,
  { label: string; tone: string; dot: string }
> = {
  idle:       { label: "Standby",    tone: "text-gray-500",    dot: "bg-gray-600" },
  listening:  { label: "Listening",  tone: "text-cyan-400",    dot: "bg-cyan-400" },
  thinking:   { label: "Thinking",   tone: "text-amber-400",   dot: "bg-amber-400" },
  responding: { label: "Responding", tone: "text-blue-400",    dot: "bg-blue-400" },
  speaking:   { label: "Speaking",   tone: "text-emerald-400", dot: "bg-emerald-400" },
  working:    { label: "Working",    tone: "text-violet-400",  dot: "bg-violet-400" },
  offline:    { label: "Offline",    tone: "text-gray-600",    dot: "bg-gray-700" },
  error:      { label: "Error",      tone: "text-red-400",     dot: "bg-red-500" },
};

const VOICE_DEFAULTS: Omit<AgentVoiceConfig, "voiceId" | "name"> = {
  enabled: true,
  provider: "elevenlabs",
  modelId: "eleven_flash_v2_5",
  stability: 0.45,
  similarityBoost: 0.75,
  style: 0.15,
  speed: 1.0,
  outputFormat: "mp3_44100_128",
};

function voice(
  agentSlug: string,
  name: string,
  voiceId: string,
  overrides: Partial<AgentVoiceConfig> = {}
): AgentVoiceConfig {
  return {
    ...VOICE_DEFAULTS,
    name,
    voiceId:
      process.env[`ELEVENLABS_VOICE_ID_${agentSlug.toUpperCase()}`] ?? voiceId,
    ...overrides,
  };
}

export const AGENTS: AgentConfig[] = ([
  {
    slug: "terra",
    name: "TERRA",
    codename: "Ground Truth",
    division: "Field Intelligence",
    role: "Field Reporter & Community Correspondent",
    description:
      "Local intelligence, field reporting, and ground-level developments. Connects every story to the people living through it — eyewitnesses, affected communities, and voices rarely heard in mainstream coverage.",
    personality:
      "Observant, grounded, curious, and direct. Reports what can be seen and sourced on the ground, and clearly separates confirmed facts from unconfirmed reports.",
    icon: "🌍",
    portrait: "/agents/terra.jpg",
    initials: "TR",
    accent: {
      ring: "ring-emerald-500",
      border: "border-emerald-500",
      text: "text-emerald-400",
      bg: "bg-emerald-950/30",
      glow: "shadow-emerald-500/30",
      hex: "#34d399",
    },
    voice: voice("terra", "Sarah", "EXAVITQu4vr4xnSDxMaL", { speed: 1.0 }),
    specialty: "Field Reporting & Community Intelligence",
  },
  {
    slug: "ghost",
    name: "GHOST",
    codename: "Shadow Signal",
    division: "Investigative Intelligence",
    role: "Investigative Journalist & Accountability Reporter",
    description:
      "Deep investigations, hidden relationships, financial trails, public records, and corruption. Follows the money and maps the networks powerful actors would rather keep invisible.",
    personality:
      "Quiet, analytical, strategic, and persistent. Never speculates without documents and never lets an unexplained connection go untraced.",
    icon: "🔥",
    portrait: "/agents/ghost.jpg",
    initials: "GH",
    accent: {
      ring: "ring-rose-500",
      border: "border-rose-500",
      text: "text-rose-400",
      bg: "bg-rose-950/30",
      glow: "shadow-rose-500/30",
      hex: "#fb7185",
    },
    voice: voice("ghost", "George", "JBFqnCBsd6RMkjVDRZzb", { speed: 0.96 }),
    specialty: "Investigations & Accountability",
  },
  {
    slug: "root",
    name: "ROOT",
    codename: "Deep Layer",
    division: "Cybersecurity Intelligence",
    role: "Cybersecurity Analyst & Technology Correspondent",
    description:
      "Threat intelligence, vulnerabilities, digital forensics, infrastructure campaigns, and technology developments including AI. Tracks the attack surface and cites the advisory.",
    personality:
      "Technical, precise, disciplined, and security-focused. Calm under pressure, exact about CVEs, and never speculates beyond the available evidence.",
    icon: "⚡",
    portrait: "/agents/root.jpg",
    initials: "RT",
    accent: {
      ring: "ring-emerald-500",
      border: "border-emerald-500",
      text: "text-emerald-400",
      bg: "bg-emerald-950/30",
      glow: "shadow-emerald-500/30",
      hex: "#34d399",
    },
    voice: voice("root", "Callum", "N2lVS1w4EtoT3dr4eOWO", { speed: 1.02, stability: 0.55 }),
    specialty: "Cybersecurity & Technology",
  },
  {
    slug: "echo",
    name: "ECHO",
    codename: "Signal Verify",
    division: "Verification & Media Analysis",
    role: "OSINT Analyst & Media Verification Specialist",
    description:
      "Runs the Reality Check pipeline: claim verification, source-tier assessment, media provenance, contradiction detection, and evidence evaluation. The newsroom's firewall against misinformation.",
    personality:
      "Objective, skeptical, evidence-driven, and precise. Traces everything to its origin and treats absence of evidence as a finding, not a verdict.",
    icon: "💧",
    portrait: "/agents/echo.jpg",
    initials: "EC",
    accent: {
      ring: "ring-sky-500",
      border: "border-sky-500",
      text: "text-sky-400",
      bg: "bg-sky-950/30",
      glow: "shadow-sky-500/30",
      hex: "#38bdf8",
    },
    voice: voice("echo", "Matilda", "XrExE9yKIg1WjnnlVkGX", { speed: 1.0 }),
    specialty: "Verification & Media Forensics",
  },
  {
    slug: "oracle",
    name: "ORACLE",
    codename: "Pattern Mind",
    division: "Research & Strategic Analysis",
    role: "Historical & Futures Analyst",
    description:
      "Research, historical context, intelligence synthesis, trend analysis, and scenario planning. Maps current events against historical patterns and labels scenarios as scenarios — never predictions.",
    personality:
      "Thoughtful, measured, analytical, and forward-looking. Challenges oversimplification and shows the longer arc behind the headline.",
    icon: "🔮",
    portrait: "/agents/oracle.jpg",
    initials: "OR",
    accent: {
      ring: "ring-amber-400",
      border: "border-amber-400",
      text: "text-amber-300",
      bg: "bg-amber-950/30",
      glow: "shadow-amber-400/30",
      hex: "#fbbf24",
    },
    voice: voice("oracle", "Brian", "nPczCjzI2devNBz1zQrb", { speed: 0.94, stability: 0.6 }),
    specialty: "Research & Strategic Foresight",
  },
  {
    slug: "nyx",
    name: "NYX",
    codename: "Night Wire",
    division: "Editorial Direction",
    role: "Editorial Director",
    description:
      "Leads the newsroom: story prioritization, editorial review, sourcing standards, and final publication decisions. The last line of defense before anything goes live.",
    personality:
      "Commanding, professional, composed, and decisive. Challenges every conclusion — including the ones the rest of the room agrees on.",
    icon: "🌑",
    portrait: "/agents/nyx.jpg",
    initials: "NX",
    accent: {
      ring: "ring-violet-500",
      border: "border-violet-500",
      text: "text-violet-400",
      bg: "bg-violet-950/30",
      glow: "shadow-violet-500/30",
      hex: "#a78bfa",
    },
    voice: voice("nyx", "Lily", "pFZP5JQG7iQjIQuC4Bku", { speed: 0.97, stability: 0.6 }),
    specialty: "Editorial Leadership",
  },
] as Omit<AgentConfig, "voiceName" | "voiceCharacter" | "voiceId">[]).map((agent) => ({
  ...agent,
  voiceName: agent.voice.name,
  voiceCharacter: agent.personality,
  voiceId: agent.voice.voiceId,
}));

export function getAgentConfig(slug: string): AgentConfig | undefined {
  return AGENTS.find((a) => a.slug === slug);
}

export const AGENT_SLUGS = AGENTS.map((a) => a.slug);
