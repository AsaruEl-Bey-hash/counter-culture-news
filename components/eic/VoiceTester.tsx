"use client";

import { useState, useRef } from "react";
import { AGENTS } from "@/lib/ai/agentConfig";

interface Voice {
  voice_id: string;
  name: string;
  category: string;
  labels?: Record<string, string>;
  preview_url?: string;
}

const SAMPLE_LINES: Record<string, string> = {
  terra:  "Ground truth incoming. This is TERRA, reporting from the field.",
  ghost:  "Following the money. GHOST here — the trail leads somewhere interesting.",
  root:   "ACCESS GRANTED. ROOT online. Analyzing the digital layer.",
  echo:   "Signal received. ECHO running verification. Cross-referencing now.",
  oracle: "The pattern is familiar. ORACLE analyzing historical context.",
  nyx:    "Editorial review complete. This is NYX — here is what the evidence actually supports.",
};

export function VoiceTester() {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<string>("terra");
  const [customText, setCustomText] = useState("");
  const [playing, setPlaying] = useState(false);
  const [playError, setPlayError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function loadVoices() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/eic/voice/voices");
      if (!res.ok) {
        const e = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(e.error ?? "Failed to load voices");
      }
      const data = await res.json();
      setVoices(data.voices ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function playVoice(voiceId: string) {
    setPlaying(true);
    setPlayError(null);

    // Stop any currently playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const text =
      customText.trim() ||
      SAMPLE_LINES[selectedAgent] ||
      "Testing voice for REBEL RELAY intelligence briefing.";

    try {
      const res = await fetch("/api/eic/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voiceId, text }),
      });

      if (!res.ok) {
        const e = await res.json().catch(() => ({ error: "TTS failed" }));
        throw new Error(e.error ?? "TTS failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setPlaying(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPlaying(false);
        setPlayError("Audio playback error");
        URL.revokeObjectURL(url);
      };
      await audio.play();
    } catch (err) {
      setPlayError(err instanceof Error ? err.message : "Failed");
      setPlaying(false);
    }
  }

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(false);
  }

  return (
    <div className="space-y-5">
      {/* Agent + text selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
            Agent
          </label>
          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-gray-600"
          >
            {AGENTS.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name} — {a.specialty}
                {a.voiceId ? " ✓ voice assigned" : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
            Sample text (leave blank for default)
          </label>
          <input
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder={SAMPLE_LINES[selectedAgent]}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-700 outline-none focus:border-gray-600"
          />
        </div>
      </div>

      {/* Load voices button */}
      {voices.length === 0 && (
        <button
          onClick={loadVoices}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-sm text-gray-300 disabled:opacity-50 transition-colors"
        >
          {loading ? "Loading…" : "▸ Browse ElevenLabs Voices"}
        </button>
      )}

      {error && (
        <div className="text-xs text-red-400">{error}</div>
      )}

      {/* Voice list */}
      {voices.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider">
              {voices.length} voices available
            </div>
            {playing && (
              <button
                onClick={stopAudio}
                className="text-xs text-red-400 hover:text-red-300 transition-colors"
              >
                ◼ Stop
              </button>
            )}
          </div>

          {playError && (
            <div className="text-xs text-red-400 mb-2">{playError}</div>
          )}

          <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
            {voices.map((v) => (
              <div
                key={v.voice_id}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                  selectedVoiceId === v.voice_id
                    ? "bg-gray-800 border-gray-600"
                    : "bg-gray-900 border-gray-800 hover:border-gray-700"
                }`}
                onClick={() => setSelectedVoiceId(v.voice_id)}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-white font-medium">{v.name}</div>
                  <div className="text-[10px] text-gray-600">
                    {v.category}
                    {v.labels?.gender ? ` · ${v.labels.gender}` : ""}
                    {v.labels?.accent ? ` · ${v.labels.accent}` : ""}
                    {v.labels?.use_case ? ` · ${v.labels.use_case}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                  <span className="text-[9px] font-mono text-gray-700">{v.voice_id.slice(0, 8)}…</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playVoice(v.voice_id);
                    }}
                    disabled={playing}
                    className="text-[10px] px-2 py-1 rounded border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 disabled:opacity-40 transition-colors"
                  >
                    {playing && selectedVoiceId === v.voice_id ? "▶ playing…" : "▶ test"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Assignment instructions */}
          {selectedVoiceId && (
            <div className="mt-4 p-4 bg-gray-800 border border-gray-700 rounded-lg">
              <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-2">
                To assign this voice to {AGENTS.find((a) => a.slug === selectedAgent)?.name}
              </div>
              <div className="font-mono text-xs text-emerald-400 bg-gray-900 rounded p-3 border border-gray-800">
                {`// In lib/ai/agentConfig.ts — find the ${selectedAgent} entry:`}
                {"\n"}
                {`voiceId: "${selectedVoiceId}",`}
              </div>
              <p className="text-[10px] text-gray-600 mt-2">
                Update that one line in agentConfig.ts — no rebuild needed, change takes effect immediately.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
