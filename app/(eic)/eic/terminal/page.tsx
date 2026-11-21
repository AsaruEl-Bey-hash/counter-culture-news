"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

interface TerminalLine {
  type: "input" | "output" | "error" | "system";
  text: string;
}

const HELP_TEXT = `
REBEL RELAY — EIC Terminal v1.0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
relay help          Show this help
relay status        Newsroom status overview
relay agents        List all agents and status
relay sources       List connected sources
relay stories       Recent stories summary
relay clear         Clear terminal

NOTE: This is an editorial CLI interface.
Production shell commands are not available.
`.trim();

const COMMANDS: Record<string, string> = {
  "relay help":    HELP_TEXT,
  "help":          HELP_TEXT,
  "clear":         "__CLEAR__",
  "relay clear":   "__CLEAR__",
};

export default function TerminalPage() {
  const [lines, setLines] = useState<TerminalLine[]>([
    { type: "system", text: "REBEL RELAY EIC Terminal — type 'relay help' to begin" },
    { type: "system", text: "Read-only newsroom commands; production shell access is disabled." },
  ]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIndex, setHistIndex] = useState(-1);
  const [running, setRunning] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd) return;

    const newHistory = [cmd, ...history].slice(0, 50);
    setHistory(newHistory);
    setHistIndex(-1);

    const normalized = cmd.toLowerCase();
    const result = COMMANDS[normalized];

    if (result === "__CLEAR__") {
      setLines([{ type: "system", text: "Terminal cleared." }]);
    } else if (result) {
      setLines((prev) => [
        ...prev,
        { type: "input", text: `$ ${cmd}` },
        { type: "output", text: result },
      ]);
    } else if (normalized.startsWith("relay ")) {
      setLines((prev) => [
        ...prev,
        { type: "input", text: `$ ${cmd}` },
        { type: "system", text: "Running approved read-only newsroom command…" },
      ]);
      setInput("");
      setRunning(true);
      try {
        const response = await fetch("/api/eic/terminal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ command: normalized }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? `Request failed (${response.status})`);
        setLines((prev) => [...prev.filter((line) => line.text !== "Running approved read-only newsroom command…"), { type: "output", text: data.output }]);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Command failed.";
        setLines((prev) => [...prev.filter((line) => line.text !== "Running approved read-only newsroom command…"), { type: "error", text: message }]);
      } finally {
        setRunning(false);
      }
    } else {
      setLines((prev) => [
        ...prev,
        { type: "input", text: `$ ${cmd}` },
        { type: "error", text: `Command not found: '${cmd}'. All EIC commands start with 'relay'. Try 'relay help'.` },
      ]);
    }

    setInput("");
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const newIdx = Math.min(histIndex + 1, history.length - 1);
      setHistIndex(newIdx);
      setInput(history[newIdx] ?? "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const newIdx = Math.max(histIndex - 1, -1);
      setHistIndex(newIdx);
      setInput(newIdx === -1 ? "" : history[newIdx] ?? "");
    }
  }

  const lineColors: Record<TerminalLine["type"], string> = {
    system: "text-gray-600",
    input:  "text-green-400",
    output: "text-gray-300",
    error:  "text-red-400",
  };

  return (
    <div className="h-full flex flex-col">
      <div className="mb-4 flex items-center justify-between flex-shrink-0">
        <div>
          <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm inline-block mb-1">
            ← Command Center
          </Link>
          <h1 className="text-xl font-bold text-white">Terminal</h1>
        </div>
        <span className="text-[10px] font-bold text-red-500 tracking-widest uppercase border border-red-900/40 px-2 py-1 rounded">
          EDITORIAL ONLY
        </span>
      </div>

      {/* Terminal window */}
      <div
        className="flex-1 bg-black border border-gray-800 rounded-xl p-5 font-mono text-sm overflow-auto cursor-text flex flex-col min-h-[400px]"
        onClick={() => inputRef.current?.focus()}
      >
        <div className="flex-1">
          {lines.map((line, i) => (
            <div key={i} className={`whitespace-pre-wrap leading-relaxed ${lineColors[line.type]}`}>
              {line.text}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input line */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-900">
          <span className="text-green-500">$</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={running}
            className="flex-1 bg-transparent text-green-400 outline-none caret-green-400 placeholder-gray-700"
            placeholder="relay help"
            autoFocus
            autoComplete="off"
            spellCheck={false}
          />
        </form>
      </div>
    </div>
  );
}
