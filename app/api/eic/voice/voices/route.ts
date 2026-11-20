/**
 * GET /api/eic/voice/voices
 * Lists all ElevenLabs voices available on the account.
 * EIC-only. Used by the voice testing UI to browse and test voices.
 */
import { requireEICApi } from "@/lib/eic/auth";
import { listVoices } from "@/lib/ai/elevenlabs";
import { NextResponse } from "next/server";

export async function GET() {
  const auth = await requireEICApi();
  if (!auth.ok) return auth.response;

  if (!process.env.ELEVENLABS_API_KEY) {
    return NextResponse.json(
      { error: "ELEVENLABS_API_KEY not configured" },
      { status: 503 }
    );
  }

  try {
    const voices = await listVoices();
    return NextResponse.json({ voices });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list voices" },
      { status: 500 }
    );
  }
}
