/**
 * lib/ai/elevenlabs.ts
 *
 * ElevenLabs TTS integration for agent voices.
 *
 * SECURITY: ELEVENLABS_API_KEY is server-side only — never client-side.
 * COST: Uses eleven_flash_v2_5 (lowest latency + cost) by default.
 *       Flash model: ~$0.08 / 1k chars — cheapest option.
 *
 * VOICE IDs: null until approved via /api/eic/voice/test
 * Workflow: test short samples → approve → assign voiceId in agentConfig.ts
 */

export const ELEVENLABS_BASE = "https://api.elevenlabs.io/v1";

/** Lowest-cost model — use until voice quality is approved */
export const DEFAULT_MODEL = "eleven_flash_v2_5";

/** Higher quality, same price tier — upgrade after approval */
export const QUALITY_MODEL = "eleven_turbo_v2_5";

export interface TTSOptions {
  voiceId: string;
  text: string;
  /** Defaults to eleven_flash_v2_5 */
  modelId?: string;
  /** 0–1, default 0.5 */
  stability?: number;
  /** 0–1, default 0.75 */
  similarityBoost?: number;
  /** 0–1, default 0.0 — higher = more expressive */
  style?: number;
}

/**
 * Convert text to speech using ElevenLabs.
 * Returns a Response containing the audio stream (audio/mpeg).
 * Caller is responsible for streaming the response to the client.
 */
export async function textToSpeech(opts: TTSOptions): Promise<Response> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY is not configured");
  }

  const {
    voiceId,
    text,
    modelId = DEFAULT_MODEL,
    stability = 0.5,
    similarityBoost = 0.75,
    style = 0.0,
  } = opts;

  const res = await fetch(`${ELEVENLABS_BASE}/text-to-speech/${voiceId}/stream`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      voice_settings: {
        stability,
        similarity_boost: similarityBoost,
        style,
        use_speaker_boost: true,
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => "unknown error");
    throw new Error(`ElevenLabs TTS failed (${res.status}): ${err}`);
  }

  return res;
}

/**
 * List all available voices for the account.
 * Used by the voice testing UI.
 */
export async function listVoices(): Promise<ElevenLabsVoice[]> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is not configured");

  const res = await fetch(`${ELEVENLABS_BASE}/voices`, {
    headers: { "xi-api-key": apiKey },
  });

  if (!res.ok) {
    throw new Error(`ElevenLabs list voices failed (${res.status})`);
  }

  const data = await res.json();
  return data.voices ?? [];
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category: string;
  labels?: Record<string, string>;
  preview_url?: string;
}
