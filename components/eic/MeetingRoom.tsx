"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { AGENTS, type AgentConfig } from "@/lib/ai/agentConfig";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

type AgentStatus = "idle" | "queued" | "thinking" | "streaming" | "speaking" | "done" | "error";

interface TranscriptEntry {
  id: string;
  agentSlug: string;
  agentName: string;
  text: string;
  streaming: boolean;
}

interface MeetingState {
  phase: "setup" | "running" | "done";
  topic: string;
  selectedSlugs: string[];
  agentStatuses: Record<string, AgentStatus>;
  transcript: TranscriptEntry[];
  currentAgent: string | null;
  error: string | null;
}

// ─────────────────────────────────────────────
// Agent Ring — cinematic circular layout
// ─────────────────────────────────────────────

function AgentRingNode({
  agent,
  status,
  isSelected,
  onToggle,
  phase,
}: {
  agent: AgentConfig;
  status: AgentStatus;
  isSelected: boolean;
  onToggle: () => void;
  phase: MeetingState["phase"];
}) {
  const isInteractive = phase === "setup";

  const ringClass =
    status === "speaking"
      ? `ring-2 ${agent.accent.ring} animate-pulse shadow-lg ${agent.accent.glow}`
      : status === "streaming"
      ? `ring-2 ${agent.accent.ring} opacity-80`
      : status === "thinking"
      ? `ring-1 ${agent.accent.ring} opacity-60`
      : status === "done"
      ? `ring-1 ${agent.accent.ring} opacity-40`
      : status === "queued"
      ? `ring-1 ring-gray-600`
      : isSelected
      ? `ring-2 ${agent.accent.ring}`
      : "ring-1 ring-gray-700 opacity-40";

  const bgClass =
    isSelected || status !== "idle" ? agent.accent.bg : "bg-gray-900";

  return (
    <button
      onClick={isInteractive ? onToggle : undefined}
      disabled={!isInteractive}
      className={`relative flex flex-col items-center gap-1.5 ${
        isInteractive ? "cursor-pointer" : "cursor-default"
      }`}
      title={agent.name}
    >
      {/* Avatar circle */}
      <div
        className={`
          relative w-16 h-16 rounded-full border-2 flex items-center justify-center
          transition-all duration-300
          ${bgClass} ${ringClass}
          ${status === "speaking" ? "scale-110" : ""}
          ${isInteractive && !isSelected ? "hover:opacity-70 hover:scale-105" : ""}
        `}
      >
        {agent.portrait ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={agent.portrait}
            alt={agent.name}
            className="w-full h-full rounded-full object-cover"
          />
        ) : (
          <span className={`text-sm font-black tracking-wider ${agent.accent.text}`}>
            {agent.initials}
          </span>
        )}

        {/* Speaking audio pulse */}
        {status === "speaking" && (
          <div
            className={`absolute inset-0 rounded-full border-2 ${agent.accent.border} animate-ping opacity-30`}
          />
        )}

        {/* Streaming text cursor */}
        {status === "streaming" && (
          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center">
            <div className={`w-1.5 h-1.5 rounded-full bg-current ${agent.accent.text} animate-bounce`} />
          </div>
        )}

        {/* Thinking dots */}
        {status === "thinking" && (
          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-gray-500 animate-pulse" />
          </div>
        )}

        {/* Done check */}
        {status === "done" && (
          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center">
            <span className="text-[8px] text-green-400">✓</span>
          </div>
        )}
      </div>

      {/* Name + status label */}
      <div className="text-center">
        <div
          className={`text-[10px] font-bold uppercase tracking-widest ${
            status === "speaking" || status === "streaming"
              ? agent.accent.text
              : isSelected
              ? "text-white"
              : "text-gray-600"
          }`}
        >
          {agent.name}
        </div>
        <div className="text-[9px] text-gray-700 leading-none">
          {status === "speaking"  ? "▶ speaking"   :
           status === "streaming" ? "typing…"      :
           status === "thinking"  ? "thinking…"    :
           status === "queued"    ? "queued"        :
           status === "done"      ? "done"          :
           status === "error"     ? "error"         :
           isSelected             ? "selected"      : "standby"}
        </div>
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────
// Circular arrangement — 6 agents around a ring
// ─────────────────────────────────────────────

function AgentRing({
  agentStatuses,
  selectedSlugs,
  onToggle,
  phase,
}: {
  agentStatuses: Record<string, AgentStatus>;
  selectedSlugs: string[];
  onToggle: (slug: string) => void;
  phase: MeetingState["phase"];
}) {
  const radius = 130;
  const cx = 160;
  const cy = 160;

  return (
    <div className="relative mx-auto" style={{ width: 320, height: 320 }}>
      <svg className="absolute inset-0 pointer-events-none" width={320} height={320}>
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none" stroke="#1f2937" strokeWidth={1} strokeDasharray="4 4"
        />
        {phase === "running" && (
          <circle cx={cx} cy={cy} r={12} fill="#1f2937" stroke="#374151" strokeWidth={1} />
        )}
      </svg>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {phase === "running" ? (
          <div className="w-5 h-5 rounded-full bg-red-900/40 border border-red-800/40 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
          </div>
        ) : (
          <span className="text-gray-800 text-[10px] font-bold">⬡</span>
        )}
      </div>

      {AGENTS.map((agent, i) => {
        const angle = (i / AGENTS.length) * 2 * Math.PI - Math.PI / 2;
        const x = cx + radius * Math.cos(angle) - 32;
        const y = cy + radius * Math.sin(angle) - 40;
        return (
          <div key={agent.slug} className="absolute" style={{ left: x, top: y }}>
            <AgentRingNode
              agent={agent}
              status={agentStatuses[agent.slug] ?? "idle"}
              isSelected={selectedSlugs.includes(agent.slug)}
              onToggle={() => onToggle(agent.slug)}
              phase={phase}
            />
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────
// Transcript panel
// ─────────────────────────────────────────────

function TranscriptPanel({
  transcript,
  speakingSlug,
}: {
  transcript: TranscriptEntry[];
  speakingSlug: string | null;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  if (transcript.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-700 text-sm">
        Transcript will appear here during the briefing
      </div>
    );
  }

  const agentBySlug = Object.fromEntries(AGENTS.map((a) => [a.slug, a]));

  return (
    <div className="flex-1 overflow-y-auto space-y-4 pr-1">
      {transcript.map((entry) => {
        const cfg = agentBySlug[entry.agentSlug];
        const isVoicePlaying = speakingSlug === entry.agentSlug && !entry.streaming;
        return (
          <div key={entry.id} className="flex gap-3">
            <div
              className={`flex-shrink-0 w-8 h-8 rounded-full border flex items-center justify-center text-[10px] font-black transition-all duration-300 ${
                cfg
                  ? `${cfg.accent.bg} ${cfg.accent.border} ${cfg.accent.text}`
                  : "bg-gray-800 border-gray-700 text-gray-500"
              } ${isVoicePlaying ? "scale-110 shadow-md" : ""}`}
            >
              {cfg?.initials ?? entry.agentSlug.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 mb-1">
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest ${cfg?.accent.text ?? "text-gray-400"}`}
                >
                  {entry.agentName}
                </span>
                {entry.streaming && (
                  <span className="text-[9px] text-gray-700 animate-pulse">typing…</span>
                )}
                {isVoicePlaying && (
                  <span className={`text-[9px] animate-pulse ${cfg?.accent.text ?? "text-gray-400"}`}>
                    ▶ speaking
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                {entry.text}
                {entry.streaming && (
                  <span className="inline-block w-1.5 h-3.5 bg-gray-500 animate-pulse ml-0.5 align-middle" />
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Meeting Room
// ─────────────────────────────────────────────

export function MeetingRoom() {
  const [state, setState] = useState<MeetingState>({
    phase: "setup",
    topic: "",
    selectedSlugs: AGENTS.map((a) => a.slug),
    agentStatuses: Object.fromEntries(AGENTS.map((a) => [a.slug, "idle" as AgentStatus])),
    transcript: [],
    currentAgent: null,
    error: null,
  });

  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceSpeakingSlug, setVoiceSpeakingSlug] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<(() => void) | null>(null);

  // Stop any current audio
  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setVoiceSpeakingSlug(null);
  }

  // Play TTS for an agent — keeps ring status "speaking" until audio ends
  const playAgentVoice = useCallback(
    async (agentSlug: string, fullText: string) => {
      if (voiceMuted) {
        // Muted — immediately mark done
        setState((prev) => ({
          ...prev,
          agentStatuses: { ...prev.agentStatuses, [agentSlug]: "done" },
        }));
        return;
      }

      stopAudio();

      // Cap at 500 chars for cost control — read the opening of long responses
      const ttsText = fullText.length > 500 ? fullText.slice(0, 497) + "…" : fullText;

      // Set ring to "speaking" for TTS playback
      setState((prev) => ({
        ...prev,
        agentStatuses: { ...prev.agentStatuses, [agentSlug]: "speaking" },
      }));
      setVoiceSpeakingSlug(agentSlug);

      try {
        const res = await fetch("/api/eic/voice/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agentSlug, text: ttsText }),
        });

        if (!res.ok) {
          // TTS failed — mark done silently, don't surface to user
          setState((prev) => ({
            ...prev,
            agentStatuses: { ...prev.agentStatuses, [agentSlug]: "done" },
          }));
          setVoiceSpeakingSlug(null);
          return;
        }

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          URL.revokeObjectURL(url);
          audioRef.current = null;
          setState((prev) => ({
            ...prev,
            agentStatuses: { ...prev.agentStatuses, [agentSlug]: "done" },
          }));
          setVoiceSpeakingSlug(null);
        };

        audio.onerror = () => {
          URL.revokeObjectURL(url);
          audioRef.current = null;
          setState((prev) => ({
            ...prev,
            agentStatuses: { ...prev.agentStatuses, [agentSlug]: "done" },
          }));
          setVoiceSpeakingSlug(null);
        };

        await audio.play();
      } catch {
        setState((prev) => ({
          ...prev,
          agentStatuses: { ...prev.agentStatuses, [agentSlug]: "done" },
        }));
        setVoiceSpeakingSlug(null);
      }
    },
    [voiceMuted]
  );

  const toggleAgent = useCallback((slug: string) => {
    setState((prev) => {
      const isSelected = prev.selectedSlugs.includes(slug);
      return {
        ...prev,
        selectedSlugs: isSelected
          ? prev.selectedSlugs.filter((s) => s !== slug)
          : [...prev.selectedSlugs, slug],
      };
    });
  }, []);

  const startMeeting = useCallback(async () => {
    if (!state.topic.trim() || !state.selectedSlugs.length) return;

    stopAudio();
    setVoiceSpeakingSlug(null);

    setState((prev) => ({
      ...prev,
      phase: "running",
      transcript: [],
      currentAgent: null,
      error: null,
      agentStatuses: Object.fromEntries(
        AGENTS.map((a) => [
          a.slug,
          prev.selectedSlugs.includes(a.slug) ? ("queued" as AgentStatus) : ("idle" as AgentStatus),
        ])
      ),
    }));

    let isCancelled = false;
    abortRef.current = () => { isCancelled = true; };

    // Track pending voice tasks — resolve after SSE completes
    const voiceQueue: Array<{ slug: string; text: string }> = [];
    let voiceChainPromise = Promise.resolve();

    function enqueueVoice(slug: string, text: string) {
      voiceQueue.push({ slug, text });
      voiceChainPromise = voiceChainPromise.then(() => {
        if (isCancelled) return;
        const item = voiceQueue.shift();
        if (item) return playAgentVoice(item.slug, item.text);
      });
    }

    try {
      const res = await fetch("/api/eic/meeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: state.topic, agents: state.selectedSlugs }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: "Request failed" }));
        setState((prev) => ({ ...prev, phase: "done", error: err.error ?? "Request failed" }));
        return;
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";

      while (true) {
        if (isCancelled) break;
        const { done, value } = await reader.read();
        if (done) break;

        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n\n");
        buf = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            handleSSEEvent(event, enqueueVoice);
          } catch {
            // malformed chunk — ignore
          }
        }
      }
    } catch (err) {
      setState((prev) => ({
        ...prev,
        phase: "done",
        error: err instanceof Error ? err.message : "Connection failed",
      }));
    }
  }, [state.topic, state.selectedSlugs, playAgentVoice]);

  function handleSSEEvent(
    event: Record<string, unknown>,
    enqueueVoice: (slug: string, text: string) => void
  ) {
    const type = event.type as string;
    const agentSlug = event.agent as string | undefined;

    if (type === "agent_start") {
      setState((prev) => ({
        ...prev,
        currentAgent: agentSlug ?? null,
        agentStatuses: {
          ...prev.agentStatuses,
          ...(agentSlug ? { [agentSlug]: "thinking" as AgentStatus } : {}),
        },
        transcript: [
          ...prev.transcript,
          {
            id: `${agentSlug}-${Date.now()}`,
            agentSlug: agentSlug ?? "",
            agentName: AGENTS.find((a) => a.slug === agentSlug)?.name ?? agentSlug ?? "",
            text: "",
            streaming: true,
          },
        ],
      }));
    } else if (type === "token") {
      const text = event.text as string;
      setState((prev) => {
        const transcript = [...prev.transcript];
        const last = transcript[transcript.length - 1];
        if (last && last.agentSlug === agentSlug) {
          transcript[transcript.length - 1] = {
            ...last,
            text: last.text + text,
            streaming: true,
          };
        }
        return {
          ...prev,
          agentStatuses: {
            ...prev.agentStatuses,
            ...(agentSlug ? { [agentSlug]: "streaming" as AgentStatus } : {}),
          },
          transcript,
        };
      });
    } else if (type === "agent_done") {
      const fullText = (event.fullText as string) ?? "";
      setState((prev) => {
        const transcript = [...prev.transcript];
        const last = transcript[transcript.length - 1];
        if (last && last.agentSlug === agentSlug) {
          transcript[transcript.length - 1] = { ...last, streaming: false };
        }
        return { ...prev, transcript };
        // Note: status stays on current until voice plays
      });
      // Enqueue voice — plays sequentially after SSE stream
      if (agentSlug && fullText) {
        enqueueVoice(agentSlug, fullText);
      } else if (agentSlug) {
        setState((prev) => ({
          ...prev,
          agentStatuses: { ...prev.agentStatuses, [agentSlug]: "done" },
        }));
      }
    } else if (type === "agent_error") {
      setState((prev) => ({
        ...prev,
        agentStatuses: {
          ...prev.agentStatuses,
          ...(agentSlug ? { [agentSlug]: "error" as AgentStatus } : {}),
        },
      }));
    } else if (type === "meeting_done") {
      setState((prev) => ({ ...prev, phase: "done", currentAgent: null }));
    } else if (type === "error") {
      setState((prev) => ({
        ...prev,
        phase: "done",
        error: (event.message as string) ?? "Meeting error",
        currentAgent: null,
      }));
    }
  }

  const resetMeeting = useCallback(() => {
    abortRef.current?.();
    stopAudio();
    setState({
      phase: "setup",
      topic: "",
      selectedSlugs: AGENTS.map((a) => a.slug),
      agentStatuses: Object.fromEntries(AGENTS.map((a) => [a.slug, "idle" as AgentStatus])),
      transcript: [],
      currentAgent: null,
      error: null,
    });
  }, []);

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Header */}
      <div className="flex-shrink-0 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold text-red-500 tracking-widest uppercase mb-1">
              ⬡ REBEL RELAY — INTELLIGENCE BRIEFING
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">Meeting Room</h1>
          </div>
          <div className="flex items-center gap-2">
            {/* Voice mute toggle */}
            <button
              onClick={() => {
                if (!voiceMuted) stopAudio();
                setVoiceMuted((m) => !m);
              }}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                voiceMuted
                  ? "text-gray-600 border-gray-800 hover:border-gray-700"
                  : "text-gray-400 border-gray-700 hover:border-gray-600"
              }`}
              title={voiceMuted ? "Voice muted — click to unmute" : "Voice on — click to mute"}
            >
              {voiceMuted ? "🔇" : "🔊"}
              <span>{voiceMuted ? "Muted" : "Voice on"}</span>
            </button>

            {state.phase !== "setup" && (
              <button
                onClick={resetMeeting}
                className="text-xs text-gray-500 hover:text-gray-300 border border-gray-800 hover:border-gray-700 px-3 py-1.5 rounded-lg transition-colors"
              >
                ↺ New Briefing
              </button>
            )}
          </div>
        </div>
        {state.topic && state.phase !== "setup" && (
          <div className="mt-2 text-sm text-gray-500 font-medium border-l-2 border-gray-700 pl-3">
            {state.topic}
          </div>
        )}
      </div>

      {/* Main layout */}
      <div className="flex-1 flex gap-6 min-h-0">
        {/* Left — Agent Ring + controls */}
        <div className="flex-shrink-0 flex flex-col items-center gap-5 w-80">
          <AgentRing
            agentStatuses={state.agentStatuses}
            selectedSlugs={state.selectedSlugs}
            onToggle={toggleAgent}
            phase={state.phase}
          />

          {/* Setup controls */}
          {state.phase === "setup" && (
            <div className="w-full space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
                  Briefing Topic
                </label>
                <textarea
                  value={state.topic}
                  onChange={(e) => setState((prev) => ({ ...prev, topic: e.target.value }))}
                  placeholder="What do you need the team to analyze?"
                  rows={3}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-700 resize-none outline-none focus:border-gray-600 transition-colors"
                />
              </div>
              <div className="text-[10px] text-gray-700">
                {state.selectedSlugs.length} of {AGENTS.length} agents selected
                {state.selectedSlugs.length === 0 && (
                  <span className="text-red-700 ml-1">— select at least one</span>
                )}
              </div>
              <button
                onClick={startMeeting}
                disabled={!state.topic.trim() || !state.selectedSlugs.length}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-red-700 hover:bg-red-600 disabled:bg-gray-800 disabled:text-gray-600 text-white font-bold text-sm transition-colors"
              >
                ◈ CALL THE MEETING
              </button>
            </div>
          )}

          {/* Running status */}
          {state.phase === "running" && (
            <div className="text-center space-y-1">
              <div className="text-xs text-gray-500 animate-pulse">Briefing in progress…</div>
              {voiceSpeakingSlug && (
                <div className={`text-[10px] font-bold uppercase tracking-widest ${
                  AGENTS.find((a) => a.slug === voiceSpeakingSlug)?.accent.text ?? "text-gray-400"
                }`}>
                  ▶ {AGENTS.find((a) => a.slug === voiceSpeakingSlug)?.name ?? voiceSpeakingSlug} speaking
                </div>
              )}
              {!voiceSpeakingSlug && state.currentAgent && (
                <div className="text-[10px] text-gray-700">
                  {AGENTS.find((a) => a.slug === state.currentAgent)?.name ?? state.currentAgent} writing…
                </div>
              )}
            </div>
          )}

          {/* Done status */}
          {state.phase === "done" && (
            <div className="text-center space-y-2">
              {state.error ? (
                <div className="text-xs text-red-400">{state.error}</div>
              ) : (
                <div className="text-xs text-green-400">Briefing complete</div>
              )}
            </div>
          )}
        </div>

        {/* Right — Transcript */}
        <div className="flex-1 bg-gray-900 border border-gray-800 rounded-xl p-5 flex flex-col min-h-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4 flex-shrink-0">
            <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider">
              Intelligence Transcript
            </div>
            {state.transcript.length > 0 && (
              <div className="text-[10px] text-gray-700">
                {state.transcript.length} correspondent{state.transcript.length !== 1 ? "s" : ""} reported
              </div>
            )}
          </div>
          <TranscriptPanel
            transcript={state.transcript}
            speakingSlug={voiceSpeakingSlug}
          />
        </div>
      </div>
    </div>
  );
}
