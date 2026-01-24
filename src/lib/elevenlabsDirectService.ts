// ElevenLabs TTS Service - Direct API Integration (No Supabase)
// Fixes CORS issues by using backend proxy

import { logger } from "./logger";

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category?: string;
  labels?: Record<string, string>;
}

export interface ElevenLabsOptions {
  voice_id?: string;
  model_id?: string;
  stability?: number;
  similarity_boost?: number;
  style?: number;
  use_speaker_boost?: boolean;
}

export interface ElevenLabsStatus {
  connected: boolean;
  voices?: ElevenLabsVoice[];
  error?: string;
  latency?: number;
}

// Default high-quality voice
const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"; // Rachel - warm, professional

// Get ElevenLabs API key from environment
function getApiKey(): string | null {
  return import.meta.env.VITE_ELEVENLABS_API_KEY || null;
}

// Base URL - use proxy in production to avoid CORS
function getBaseUrl(): string {
  return import.meta.env.PROD
    ? "/api/elevenlabs" // Proxy through nginx
    : "https://api.elevenlabs.io";
}

// Test ElevenLabs connection
export async function testElevenLabsConnection(): Promise<ElevenLabsStatus> {
  const apiKey = getApiKey();

  if (!apiKey) {
    return {
      connected: false,
      error: "ElevenLabs API key not configured. Set VITE_ELEVENLABS_API_KEY."
    };
  }

  try {
    const start = Date.now();
    const baseUrl = getBaseUrl();

    // Test by getting user info
    const response = await fetch(`${baseUrl}/v1/user`, {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
        ...(import.meta.env.PROD ? { "x-api-key": apiKey } : {})
      },
      signal: AbortSignal.timeout(10000)
    });

    const latency = Date.now() - start;

    if (!response.ok) {
      const error = await response.text();
      return {
        connected: false,
        error: `HTTP ${response.status}: ${error}`
      };
    }

    const data = await response.json();

    return {
      connected: true,
      latency,
      charactersRemaining: data.subscription?.character_count || 0
    };
  } catch (e) {
    return {
      connected: false,
      error: e instanceof Error ? e.message : "Connection failed"
    };
  }
}

// Get available voices
export async function getElevenLabsVoices(): Promise<ElevenLabsVoice[]> {
  const apiKey = getApiKey();

  if (!apiKey) {
    logger.warn("[ElevenLabs] Cannot fetch voices - API key not configured");
    return [];
  }

  try {
    const baseUrl = getBaseUrl();

    const response = await fetch(`${baseUrl}/v1/voices`, {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
        ...(import.meta.env.PROD ? { "x-api-key": apiKey } : {})
      },
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      logger.warn("[ElevenLabs] Failed to fetch voices:", response.status);
      return [];
    }

    const data = await response.json();
    return data.voices || [];
  } catch (e) {
    logger.warn("[ElevenLabs] Failed to fetch voices:", e);
    return [];
  }
}

// Synthesize speech - Direct API
export async function synthesizeElevenLabsSpeech(
  text: string,
  options: ElevenLabsOptions = {}
): Promise<ArrayBuffer | null> {
  const apiKey = getApiKey();

  if (!apiKey) {
    logger.error("[ElevenLabs] Cannot synthesize speech - API key not configured");
    return null;
  }

  if (!text || text.trim().length === 0) {
    logger.warn("[ElevenLabs] Empty text provided for synthesis");
    return null;
  }

  try {
    const baseUrl = getBaseUrl();
    const voiceId = options.voice_id || DEFAULT_VOICE_ID;
    const modelId = options.model_id || "eleven_multilingual_v2";

    logger.debug(`[ElevenLabs] Synthesizing: "${text.substring(0, 50)}..." with voice ${voiceId}`);

    const response = await fetch(`${baseUrl}/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "Accept": "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
        ...(import.meta.env.PROD ? { "x-api-key": apiKey } : {})
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: {
          stability: options.stability ?? 0.5,
          similarity_boost: options.similarity_boost ?? 0.75,
          style: options.style ?? 0.0,
          use_speaker_boost: options.use_speaker_boost ?? true
        }
      }),
      signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`ElevenLabs synthesis failed (${response.status}): ${error}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    logger.debug("[ElevenLabs] Synthesis successful", {
      voiceId,
      audioSize: arrayBuffer.byteLength
    });

    return arrayBuffer;
  } catch (e) {
    logger.error("[ElevenLabs] Synthesis error:", e);
    return null;
  }
}

// Streaming synthesis (for future use)
export async function* synthesizeElevenLabsStream(
  text: string,
  options: ElevenLabsOptions = {}
): AsyncGenerator<ArrayBuffer, void, unknown> {
  const apiKey = getApiKey();

  if (!apiKey) {
    logger.error("[ElevenLabs] Cannot synthesize speech - API key not configured");
    return;
  }

  try {
    const baseUrl = getBaseUrl();
    const voiceId = options.voice_id || DEFAULT_VOICE_ID;
    const modelId = options.model_id || "eleven_multilingual_v2";

    const response = await fetch(`${baseUrl}/v1/text-to-speech/${voiceId}/stream`, {
      method: "POST",
      headers: {
        "Accept": "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
        ...(import.meta.env.PROD ? { "x-api-key": apiKey } : {})
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: {
          stability: options.stability ?? 0.5,
          similarity_boost: options.similarity_boost ?? 0.75
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Streaming failed: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("No response body");
    }

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      yield value.buffer;
    }
  } catch (e) {
    logger.error("[ElevenLabs] Streaming error:", e);
  }
}

// Audio player helper
let currentAudio: HTMLAudioElement | null = null;

export function getElevenLabsPlayer(): HTMLAudioElement {
  if (!currentAudio) {
    currentAudio = new Audio();
  }
  return currentAudio;
}

export function stopElevenLabsSpeech(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
}

// Play synthesized speech
export async function speakElevenLabs(text: string, options: ElevenLabsOptions = {}): Promise<void> {
  try {
    const audioBuffer = await synthesizeElevenLabsSpeech(text, options);

    if (!audioBuffer) {
      throw new Error("No audio buffer received");
    }

    const blob = new Blob([audioBuffer], { type: "audio/mpeg" });
    const url = URL.createObjectURL(blob);

    const audio = getElevenLabsPlayer();
    audio.src = url;

    await audio.play();

    // Clean up URL after playing
    audio.onended = () => {
      URL.revokeObjectURL(url);
    };
  } catch (e) {
    logger.error("[ElevenLabs] Playback error:", e);
    throw e;
  }
}
