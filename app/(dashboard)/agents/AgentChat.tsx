"use client";

import { useChat } from "ai/react";
import { useState, useRef, useEffect } from "react";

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
};

export function AgentChat({ agents, hasOpenAI }: Props) {
  const [activeSlug, setActiveSlug] = useState<string>(agents[0]?.slug ?? "");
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
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom on new message chunks
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Reset messages and re-focus input when switching agents
  function switchAgent(slug: string) {
    if (slug === activeSlug) return;
    setActiveSlug(slug);
    setMessages([]);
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
    <div className="flex flex-1 min-h-0 gap-4 h-full">
      {/* ── Agent Roster ───────────────────────────────────────────────────── */}
      <aside className="w-52 flex-shrink-0 flex flex-col gap-1">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-gray-600 px-1 pb-2">
          Correspondents
        </div>
        {agents.map((agent) => {
          const isSelected = agent.slug === activeSlug;
          return (
            <button
              key={agent.slug}
              onClick={() => switchAgent(agent.slug)}
              className={`w-full text-left px-3 py-3 rounded-xl border transition-all ${
                isSelected
                  ? `${agent.colors.bg} ${agent.colors.border} border`
                  : "bg-gray-900/50 border-gray-800/60 hover:bg-gray-800/60 hover:border-gray-700"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg leading-none">{agent.icon}</span>
                <span
                  className={`text-sm font-semibold ${
                    isSelected ? agent.colors.accent : "text-gray-300"
                  }`}
                >
                  {agent.name}
                </span>
              </div>
              <div className="text-xs text-gray-500 leading-snug line-clamp-2">
                {agent.role ?? ""}
              </div>
              {agent._count.runs > 0 && (
                <div className="mt-1.5 text-[10px] text-gray-600">
                  {agent._count.runs} run{agent._count.runs !== 1 ? "s" : ""}
                </div>
              )}
            </button>
          );
        })}
      </aside>

      {/* ── Chat Panel ─────────────────────────────────────────────────────── */}
      <div
        className={`flex-1 flex flex-col min-h-0 rounded-xl border ${activeAgent.colors.border} ${activeAgent.colors.bg} overflow-hidden`}
      >
        {/* Agent header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-800/50 flex-shrink-0">
          <span className="text-2xl leading-none">{activeAgent.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`font-bold text-base ${activeAgent.colors.accent}`}
              >
                {activeAgent.name}
              </span>
              <span className="text-xs text-gray-600">·</span>
              <span className="text-xs text-gray-500">{activeAgent.role ?? ""}</span>
            </div>
            {activeAgent.description && (
              <p className="text-xs text-gray-600 mt-0.5 truncate">
                {activeAgent.description}
              </p>
            )}
          </div>
          {/* Skills chips */}
          {activeAgent.skills.slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="hidden md:inline-flex text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-400 border border-gray-700"
            >
              {skill}
            </span>
          ))}
          {!hasOpenAI && (
            <span className="text-[10px] text-yellow-500 bg-yellow-950/50 border border-yellow-800/50 px-2 py-0.5 rounded-full">
              No API Key
            </span>
          )}
        </div>

        {/* Message thread */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-h-0">
          {messages.length === 0 && (
            <EmptyState agent={activeAgent} hasOpenAI={hasOpenAI} />
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${
                msg.role === "user" ? "flex-row-reverse" : "flex-row"
              }`}
            >
              {/* Avatar */}
              <div
                className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm ${
                  msg.role === "user"
                    ? "bg-gray-700 text-gray-300"
                    : `${activeAgent.colors.bg} border ${activeAgent.colors.border}`
                }`}
              >
                {msg.role === "user" ? "U" : activeAgent.icon}
              </div>

              {/* Bubble */}
              <div
                className={`max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-gray-800 text-gray-100 rounded-tr-sm"
                    : "bg-gray-900 border border-gray-800 text-gray-200 rounded-tl-sm"
                }`}
              >
                <MessageContent content={msg.content} />
              </div>
            </div>
          ))}

          {/* Loading indicator — streaming in progress */}
          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex gap-3">
              <div
                className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm ${activeAgent.colors.bg} border ${activeAgent.colors.border}`}
              >
                {activeAgent.icon}
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl rounded-tl-sm px-4 py-3">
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
        <div className="flex-shrink-0 border-t border-gray-800/50 px-4 py-3">
          <form onSubmit={handleSubmit} className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  hasOpenAI
                    ? `Message ${activeAgent.name}…`
                    : "Add OPENAI_API_KEY to .env.local to enable chat"
                }
                disabled={!hasOpenAI || isLoading}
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
              disabled={!hasOpenAI || isLoading || !input.trim()}
              className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                hasOpenAI && !isLoading && input.trim()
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
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function EmptyState({
  agent,
  hasOpenAI,
}: {
  agent: Agent;
  hasOpenAI: boolean;
}) {
  const starters: Record<string, string[]> = {
    terra:  ["What's happening on the ground today?", "Find recent field reports on climate protests.", "Summarize breaking news from the last 24 hours."],
    ghost:  ["Investigate the financial ties behind this story.", "What connections exist between these entities?", "Find publicly available documents on this case."],
    root:   ["What are the latest CISA advisories?", "Explain this CVE in plain language.", "What threat actors are active this week?"],
    echo:   ["Analyze this claim for credibility.", "What open-source evidence exists for this story?", "Check this image description for red flags."],
    oracle: ["What historical patterns relate to this event?", "What do past cycles suggest about this trend?", "Build a timeline of this topic."],
    nyx:    ["Review this draft for editorial standards.", "Is this story ready to publish?", "What angles are we missing on this coverage?"],
  };

  const prompts = starters[agent.slug] ?? [];

  return (
    <div className="flex flex-col items-center justify-center h-full py-12 text-center">
      <div className="text-5xl mb-4">{agent.icon}</div>
      <div className={`text-lg font-semibold mb-1 ${agent.colors.accent}`}>
        {agent.name}
      </div>
      <div className="text-sm text-gray-500 mb-6 max-w-xs">
        {agent.role ?? ""}
      </div>

      {!hasOpenAI ? (
        <div className="bg-yellow-950/30 border border-yellow-800/40 rounded-xl px-5 py-4 max-w-sm text-sm text-yellow-400">
          Add <code className="font-mono bg-gray-800 px-1.5 py-0.5 rounded text-xs">OPENAI_API_KEY</code> to{" "}
          <code className="font-mono bg-gray-800 px-1.5 py-0.5 rounded text-xs">.env.local</code> to activate this agent.
        </div>
      ) : (
        prompts.length > 0 && (
          <div className="text-xs text-gray-600 mb-3">Try asking:</div>
        )
      )}

      {hasOpenAI && prompts.length > 0 && (
        <div className="flex flex-col gap-2 w-full max-w-sm">
          {prompts.map((p) => (
            <StarterPrompt key={p} text={p} agent={agent} />
          ))}
        </div>
      )}
    </div>
  );
}

// Starter prompt button — injects text into parent's input via a custom event
function StarterPrompt({ text, agent }: { text: string; agent: Agent }) {
  return (
    <button
      onClick={() => {
        // Dispatch a custom DOM event that the parent form can listen for
        // We use a data attribute approach instead — simpler: just find the textarea
        const ta = document.querySelector<HTMLTextAreaElement>(
          `textarea[placeholder*="${agent.name}"]`
        );
        if (ta) {
          // Trigger React synthetic change
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype,
            "value"
          )?.set;
          nativeInputValueSetter?.call(ta, text);
          ta.dispatchEvent(new Event("input", { bubbles: true }));
          ta.focus();
        }
      }}
      className={`text-left text-xs px-4 py-2.5 rounded-lg border ${agent.colors.border} ${agent.colors.bg} text-gray-400 hover:text-gray-200 transition-colors`}
    >
      "{text}"
    </button>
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
