/**
 * POST /api/eic/voice/speak
 *
 * Streams TTS audio for a given agent message.
 * EIC-only.
 *
 * Body:
 *   agentSlug: string   — used to look up voiceId from agentConfig
 *   text: string        — text to synthesize (max 500 chars for preview)
 *   voiceId?: string    — override voice ID (for testing before assignment)
 *
 * Returns: audio/mpeg stream
 */
import { requireEICApi } from "@/lib/eic/auth";
import { textToSpeech } from "@/lib/ai/elevenlabs";
import { getAgentConfig } from "@/lib/ai/agentConfig";

export async function POST(req: Request) {
  const auth = await requireEICApi();
  if (!auth.ok) return auth.response;

  if (!process.env.ELEVENLABS_API_KEY) {
    return new Response(
      JSON.stringify({ error: "ELEVENLABS_API_KEY not configured" }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const body = await req.json().catch(() => null);
  const agentSlug: string | undefined = body?.agentSlug;
  const text: string | undefined = body?.text?.trim();
  const voiceIdOverride: string | undefined = body?.voiceId;

  if (!text) {
    return new Response(JSON.stringify({ error: "text is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (text.length > 1000) {
    return new Response(
      JSON.stringify({ error: "text too long — max 1000 characters" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Resolve voice ID: override > agent config > error
  let voiceId = voiceIdOverride;
  if (!voiceId && agentSlug) {
    const cfg = getAgentConfig(agentSlug);
    voiceId = cfg?.voiceId ?? undefined;
  }

  if (!voiceId) {
    return new Response(
      JSON.stringify({
        error: "No voice ID available. Assign a voiceId in agentConfig.ts or pass voiceId override.",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const ttsResponse = await textToSpeech({ voiceId, text });

    // Stream audio directly to the client
    return new Response(ttsResponse.body, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-cache",
        "X-Agent-Slug": agentSlug ?? "unknown",
        "X-Voice-Id": voiceId,
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "TTS failed",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
