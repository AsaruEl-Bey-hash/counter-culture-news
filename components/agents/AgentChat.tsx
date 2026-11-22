"use client";

import { useChat } from "ai/react";
import { useState, useRef, useEffect } from "react";
import { AgentPortrait } from "@/components/agents/AgentPortrait";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type AgentColors = {
  accent: string;
  bg: string;
  border: string;
  accentHex: string;
};

type Agent = {
  id: string;
  name: string;
  slug: string;
  role: string | null;
  element: string | null;
  codename: string;
  specialty: string;
  voiceName: string | null;
  voiceCharacter: string;
  voiceId: string | null;
  description: string | null;
  skills: string[];
  isActive: boolean;
  icon: string;
  colors: AgentColors;
  _count: { runs: number };
};

type Props = {
  agents: Agent[];
  hasOpenAI: boolean;
  hasElevenLabs?: boolean;
  canManageVoices?: boolean;
  previewMode?: boolean;
};

const PREVIEW_REPLY: Record<string, string> = {
  terra: "I would start with the people closest to the event, establish the time and place, and separate first-hand accounts from details that still need confirmation.",
  ghost: "I would map the documented decisions and records first. Any connection that is not supported by a source stays labeled as a lead, not a finding.",
  root: "I would check the vendor advisory and CVE record, then distinguish confirmed exploitation from proof-of-concept activity and open questions.",
  echo: "I would break the statement into verifiable claims, record what supports or contradicts each one, and leave the status unverified wherever the evidence is incomplete.",
  oracle: "I would establish the historical comparison, then name both the similarities and the differences. A pattern can inform context without predicting what happens next.",
  nyx: "I would review the sourcing, framing, and evidence gaps, then return specific edits for a human editor to decide on.",
};

function previewMessages(slug: string) {
  return [
    { id: `preview-user-${slug}`, role: "user" as const, content: "How would you approach a new reporting lead?" },
    { id: `preview-agent-${slug}`, role: "assistant" as const, content: PREVIEW_REPLY[slug] ?? "I would identify what is known, what remains uncertain, and which primary sources could help answer the open questions." },
  ];
}

const VOICE_SAMPLE: Record<string, string> = {
  terra: "TERRA reporting. Start with what the community can confirm.",
  ghost: "GHOST here. Follow the record, then follow the money.",
  root: "ROOT online. The advisory and CVE record are our starting point.",
  echo: "ECHO here. Let's separate what is verified from what remains open.",
  oracle: "ORACLE. Context helps explain patterns; it does not make predictions.",
  nyx: "NYX reviewing. Keep the claim sourced and the decision human.",
};

export function AgentChat({ agents, hasOpenAI, hasElevenLabs = false, canManageVoices = false, previewMode = false }: Props) {
  const searchParams = useSearchParams();
  const requestedAgent = searchParams.get("agent");
  const storyTitle = searchParams.get("story");
  const storySource = searchParams.get("source");
  const storyUrl = searchParams.get("url");
  const [activeSlug, setActiveSlug] = useState<string>(() => agents.some((agent) => agent.slug === requestedAgent) ? requestedAgent! : agents[0]?.slug ?? "");
  const activeAgent = agents.find((a) => a.slug === activeSlug) ?? agents[0];

  // useChat is keyed by agent slug so history resets on agent switch
  const {
    messages,
    input,
    setInput,
    handleSubmit,
    isLoading,
    error,
    setMessages,
  } = useChat({
    api: `/api/agents/${activeSlug}/chat`,
    id: activeSlug,
    initialMessages: previewMode && activeAgent ? previewMessages(activeAgent.slug) : [],
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const storyPromptAdded = useRef(false);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  useEffect(() => {
    if (!storyTitle || previewMode || storyPromptAdded.current) return;
    const agentName = agents.find((agent) => agent.slug === activeSlug)?.name ?? "the selected specialist";
    setInput(`Review this source-linked story lead from your specialty as ${agentName}. Treat the lead as UNVERIFIED and do not publish or assign a final fact-check classification. Identify what the headline states, evidence available, contradictions or missing sourcing, the best next checks using your tools and skills, and what a human editor must decide. Cite sources returned by your tools.\n\nHeadline: ${storyTitle}\nPublisher: ${storySource ?? "not provided"}\nOriginal source: ${storyUrl ?? "not provided"}`);
    storyPromptAdded.current = true;
  }, [activeSlug, agents, previewMode, setInput, storySource, storyTitle, storyUrl]);

  function stopVoiceSample() {
    audioRef.current?.pause();
    audioRef.current = null;
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    setVoicePlaying(false);
    setVoiceLoading(false);
  }

  async function playVoiceSample() {
    if (!activeAgent || !canManageVoices || !hasElevenLabs) return;
    if (voicePlaying || voiceLoading) {
      stopVoiceSample();
      return;
    }
    setVoiceError(null);
    setVoiceLoading(true);
    try {
      const response = await fetch("/api/eic/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentSlug: activeAgent.slug, text: VOICE_SAMPLE[activeAgent.slug] }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error ?? "Voice preview failed.");
      }
      const url = URL.createObjectURL(await response.blob());
      audioUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = stopVoiceSample;
      audio.onerror = () => {
        stopVoiceSample();
        setVoiceError("Audio playback failed.");
      };
      await audio.play();
      setVoiceLoading(false);
      setVoicePlaying(true);
    } catch (error) {
      stopVoiceSample();
      setVoiceError(error instanceof Error ? error.message : "Voice preview failed.");
    }
  }

  // Auto-scroll to bottom on new message chunks
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Reset messages and re-focus input when switching agents
  function switchAgent(slug: string) {
    if (slug === activeSlug) return;
    stopVoiceSample();
    setActiveSlug(slug);
    setMessages(previewMode ? previewMessages(slug) : []);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  // Handle Enter key (submit) vs Shift+Enter (newline)
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        handleSubmit(e as unknown as React.FormEvent);
      }
    }
  }

  if (!activeAgent) return null;

  return (
    <>
    {storyTitle && <div role="status" className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/[.05] px-4 py-3 text-xs leading-5 text-amber-100/80">Story lead attached: <strong className="text-white">{storyTitle}</strong>{storySource ? ` · ${storySource}` : ""}. A review prompt is ready in {activeAgent.name}’s chat. Check it, then send it to run the real agent and its available tools. The response remains an AI research lead for human review.</div>}
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
      {/* ── Agent Roster ───────────────────────────────────────────────────── */}
      <aside className="flex shrink-0 flex-col gap-2 lg:w-[17rem]">
        <div className="flex items-end justify-between px-1 pb-1">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500">The relay</div>
            <div className="mt-1 font-serif text-lg font-semibold text-white">Choose a specialist</div>
          </div>
          <div className="text-[10px] text-gray-600">{agents.length} profiles</div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-col">
        {agents.map((agent) => {
          const isSelected = agent.slug === activeSlug;
          return (
            <button
              key={agent.slug}
              type="button"
              aria-pressed={isSelected}
              onClick={() => switchAgent(agent.slug)}
              className={`group flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                isSelected
                  ? "border-white/15 bg-white/[0.08] shadow-[0_14px_34px_rgba(0,0,0,.18)]"
                  : "border-white/[0.06] bg-[#11161a]/75 hover:border-white/10 hover:bg-white/[0.04]"
              }`}
            >
              <AgentPortrait slug={agent.slug} size="small" />
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-bold tracking-wide ${isSelected ? agent.colors.accent : "text-gray-200"}`}>{agent.name}</div>
                <div className="mt-0.5 truncate text-[11px] text-gray-500">{agent.specialty}</div>
              </div>
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${agent.isActive ? "bg-emerald-400" : "bg-gray-600"}`} />
            </button>
          );
        })}
        </div>
      </aside>

      {/* ── Chat Panel ─────────────────────────────────────────────────────── */}
      <div
        className="flex min-h-[35rem] flex-1 flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#101518] shadow-[0_24px_80px_rgba(0,0,0,.24)]"
      >
        {/* Agent header */}
        <div
          className="relative flex shrink-0 flex-col gap-5 overflow-hidden border-b border-white/[0.07] px-5 py-5 sm:flex-row sm:items-center sm:px-7 sm:py-6"
          style={{ backgroundImage: `radial-gradient(ellipse at 85% 0%, ${activeAgent.colors.accentHex}22, transparent 42%), linear-gradient(115deg, #171f20, #131719 55%, #111519)` }}
        >
          <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/[0.04]" />
          <AgentPortrait slug={activeAgent.slug} status={voicePlaying ? "speaking" : isLoading ? "responding" : "idle"} />
          <div className="relative min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-gray-400">{activeAgent.codename}</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-300">{activeAgent.isActive ? "Available" : "Paused"}</span>
            </div>
            <h2 className={`font-serif text-3xl font-bold tracking-tight sm:text-4xl ${activeAgent.colors.accent}`}>{activeAgent.name}</h2>
            <p className="mt-1 text-sm font-medium text-gray-200">{activeAgent.role ?? "Newsroom specialist"}</p>
            {activeAgent.description && <p className="mt-2 max-w-2xl text-xs leading-5 text-gray-400">{activeAgent.description}</p>}
          </div>
          <div className="relative min-w-[14rem] rounded-2xl border border-white/[0.08] bg-black/20 p-4 sm:max-w-[17rem]">
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-500">Voice personality</div>
            <div className="mt-2 flex items-center gap-2">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border ${activeAgent.colors.border} ${activeAgent.colors.bg} text-xs ${activeAgent.colors.accent}`}>♫</span>
              <div>
                <div className="text-sm font-semibold text-white">{activeAgent.voiceName ?? "Not assigned"}</div>
                <div className="text-[10px] text-gray-500">{activeAgent.voiceId ? hasElevenLabs ? "ElevenLabs · ready" : "Profile assigned · audio unavailable" : "Voice profile needed"}</div>
              </div>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-gray-400">{activeAgent.voiceCharacter}</p>
            {canManageVoices && <Link href="/eic/settings" className="mt-2 inline-block text-[10px] font-semibold text-emerald-300 hover:text-emerald-200">Test voice profile →</Link>}
            {canManageVoices && hasElevenLabs && <button type="button" onClick={playVoiceSample} disabled={voiceLoading} className="mt-2 ml-3 text-[10px] font-semibold text-gray-300 hover:text-white disabled:opacity-50">{voiceLoading ? "Preparing…" : voicePlaying ? "■ Stop sample" : "▶ Hear sample"}</button>}
            {voiceError && <p role="alert" className="mt-2 text-[10px] text-red-300">{voiceError}</p>}
          </div>
        </div>

        {/* Message thread */}
        {previewMode && <div className="border-b border-white/[0.06] bg-amber-300/[0.06] px-5 py-2 text-[10px] font-medium tracking-wide text-amber-200/80 sm:px-7">Interface preview · The exchange below is sample copy, not a live AI response.</div>}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7">
          {messages.length === 0 && (
            <EmptyState agent={activeAgent} hasOpenAI={hasOpenAI} onPrompt={(prompt) => setInput(prompt)} />
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${
                msg.role === "user" ? "flex-row-reverse" : "flex-row"
              }`}
            >
              {/* Avatar */}
              {msg.role === "user" ? <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-[10px] font-bold text-gray-300">YOU</div> : <AgentPortrait slug={activeAgent.slug} size="small" status={voicePlaying ? "speaking" : "idle"} />}

              {/* Bubble */}
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "rounded-tr-sm border border-white/[0.08] bg-white/[0.07] text-gray-100"
                    : "rounded-tl-sm border border-white/[0.06] bg-[#171d20] text-gray-200"
                }`}
              >
                <MessageContent content={msg.content} />
              </div>
            </div>
          ))}

          {/* Loading indicator — streaming in progress */}
          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex gap-3">
              <AgentPortrait slug={activeAgent.slug} size="small" status="responding" />
              <div className="rounded-2xl rounded-tl-sm border border-white/[0.06] bg-[#171d20] px-4 py-3">
                <TypingDots color={activeAgent.colors.accentHex} />
              </div>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="bg-red-950/40 border border-red-800/50 rounded-xl px-4 py-3 text-sm text-red-400">
              ⚠ {error.message || "An error occurred. Please try again."}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="flex-shrink-0 border-t border-white/[0.07] bg-black/10 px-4 py-4 sm:px-6">
          <form onSubmit={handleSubmit} className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  previewMode
                    ? "Preview mode · messaging disabled"
                    : hasOpenAI
                    ? `Message ${activeAgent.name}…`
                    : "Add OPENAI_API_KEY to .env.local to enable chat"
                }
                disabled={previewMode || !hasOpenAI || isLoading}
                rows={1}
                className="w-full resize-none bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:border-gray-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors leading-relaxed"
                style={{ minHeight: "44px", maxHeight: "160px" }}
                onInput={(e) => {
                  // Auto-grow textarea
                  const el = e.currentTarget;
                  el.style.height = "auto";
                  el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
                }}
              />
            </div>
            <button
              type="submit"
              disabled={previewMode || !hasOpenAI || isLoading || !input.trim()}
              className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                !previewMode && hasOpenAI && !isLoading && input.trim()
                  ? `bg-gray-700 hover:bg-gray-600 text-white`
                  : "bg-gray-800 text-gray-600 cursor-not-allowed"
              }`}
              aria-label="Send message"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-gray-500 border-t-white rounded-full animate-spin" />
              ) : (
                <SendIcon />
              )}
            </button>
          </form>
          <div className="text-[10px] text-gray-700 mt-1.5 px-1">
            Enter to send · Shift+Enter for newline
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function EmptyState({
  agent,
  hasOpenAI,
  onPrompt,
}: {
  agent: Agent;
  hasOpenAI: boolean;
  onPrompt: (prompt: string) => void;
}) {
  const starters: Record<string, string[]> = {
    terra:  ["Help me frame this as a community reporting lead.", "Which first-hand accounts should I seek out?", "What facts need confirmation before publication?"],
    ghost:  ["Build a document-led investigation plan for this lead.", "Which public records could test this allegation?", "Separate documented facts from open leads."],
    root:   ["Help assess this security advisory.", "Explain this vulnerability for a general audience.", "Separate confirmed activity from researcher claims."],
    echo:   ["Analyze this claim for credibility.", "What open-source evidence exists for this story?", "Check this image description for red flags."],
    oracle: ["What historical context should frame this story?", "Compare this event with documented precedents.", "What evidence would change this assessment?"],
    nyx:    ["Review this draft for sourcing and framing.", "Identify the open questions before publication.", "What needs human editorial review?"],
  };

  const prompts = starters[agent.slug] ?? [];

  return (
    <div className="flex h-full flex-col items-center justify-center py-12 text-center">
      <AgentPortrait slug={agent.slug} />
      <div className={`mb-1 mt-4 font-serif text-2xl font-semibold ${agent.colors.accent}`}>Start with {agent.name}</div>
      <div className="mb-6 max-w-sm text-sm leading-6 text-gray-500">{agent.codename} · {agent.role ?? "Newsroom specialist"}</div>

      {!hasOpenAI ? (
        <div className="bg-yellow-950/30 border border-yellow-800/40 rounded-xl px-5 py-4 max-w-sm text-sm text-yellow-400">
          Agent conversation is unavailable because <code className="font-mono bg-gray-800 px-1.5 py-0.5 rounded text-xs">OPENAI_API_KEY</code> is not configured.
        </div>
      ) : (
        prompts.length > 0 && (
          <div className="text-xs text-gray-600 mb-3">Try asking:</div>
        )
      )}

      {hasOpenAI && prompts.length > 0 && (
        <div className="flex flex-col gap-2 w-full max-w-sm">
          {prompts.map((p) => (
            <button key={p} type="button" onClick={() => onPrompt(p)} className={`rounded-xl border px-4 py-3 text-left text-xs leading-5 text-gray-400 transition-colors hover:text-gray-100 ${agent.colors.border} ${agent.colors.bg}`}>
              {p} <span className="ml-1 text-gray-600">↗</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MessageContent({ content }: { content: string }) {
  // Split on code blocks for basic formatting
  const parts = content.split(/(```[\s\S]*?```)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("```")) {
          const lines = part.slice(3).split("\n");
          const lang = lines[0]?.trim() || "";
          const code = lines.slice(1).join("\n").replace(/```$/, "").trimEnd();
          return (
            <pre
              key={i}
              className="mt-2 mb-1 bg-gray-950 border border-gray-800 rounded-lg p-3 text-xs font-mono overflow-x-auto whitespace-pre-wrap text-gray-300"
            >
              {lang && (
                <span className="text-gray-600 text-[10px] block mb-1">
                  {lang}
                </span>
              )}
              {code}
            </pre>
          );
        }
        // Inline bold **text**
        const formatted = part.split(/(\*\*[^*]+\*\*)/g).map((seg, j) => {
          if (seg.startsWith("**") && seg.endsWith("**")) {
            return (
              <strong key={j} className="font-semibold text-gray-100">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          return <span key={j}>{seg}</span>;
        });
        return <span key={i}>{formatted}</span>;
      })}
    </>
  );
}

function TypingDots({ color }: { color: string }) {
  return (
    <span className="flex items-center gap-1 h-5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="inline-block w-1.5 h-1.5 rounded-full animate-bounce"
          style={{
            backgroundColor: color,
            animationDelay: `${i * 150}ms`,
            opacity: 0.7,
          }}
        />
      ))}
    </span>
  );
}

function SendIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="w-4 h-4"
    >
      <path d="M3.105 2.288a.75.75 0 0 0-.826.95l1.414 4.926A1.5 1.5 0 0 0 5.135 9.25h6.115a.75.75 0 0 1 0 1.5H5.135a1.5 1.5 0 0 0-1.442 1.086l-1.414 4.926a.75.75 0 0 0 .826.95 28.897 28.897 0 0 0 15.293-7.154.75.75 0 0 0 0-1.115A28.897 28.897 0 0 0 3.105 2.288Z" />
    </svg>
  );
}
