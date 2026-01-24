// Unified TTS Provider Service - Switches between Piper and ElevenLabs
import { loadConfig } from "./selfHostedConfig";
import { synthesizeSpeech, testPiperConnection, getAudioPlayer, stopSpeaking as stopPiper } from "./piperService";
import {
  synthesizeElevenLabsSpeech,
  testElevenLabsConnection,
  getElevenLabsPlayer,
  stopElevenLabsSpeech,
  type ElevenLabsOptions,
  type ElevenLabsVoice
} from "./elevenlabsDirectService"; // FIXED: Use direct API (no Supabase, no CORS)
import { withRetry } from "./retry";
import { logger } from "./logger";

export type TTSProvider = "piper" | "elevenlabs";

export interface TTSProviderStatus {
  provider: TTSProvider;
  connected: boolean;
  error?: string;
  latency?: number;
  voices?: ElevenLabsVoice[];
  quality: "standard" | "high";
}

export interface UnifiedTTSOptions {
  provider?: TTSProvider;
  // Piper options
  voice?: string;
  speed?: number;
  pitch?: number;
  // ElevenLabs options
  voiceId?: string;
  modelId?: string;
  stability?: number;
  similarityBoost?: number;
  style?: number;
}

// Get current TTS provider from config
export function getCurrentProvider(): TTSProvider {
  const config = loadConfig();
  return config.speech.ttsProvider as TTSProvider || "piper";
}

// Test connection for specified or current provider with retry
export async function testTTSConnection(provider?: TTSProvider): Promise<TTSProviderStatus> {
  const activeProvider = provider || getCurrentProvider();

  try {
    if (activeProvider === "elevenlabs") {
      const status = await withRetry(
        () => testElevenLabsConnection(),
        { maxAttempts: 2, delayMs: 500, backoff: "linear" }
      );
      return {
        provider: "elevenlabs",
        connected: status.connected,
        error: status.error,
        latency: status.latency,
        voices: status.voices,
        quality: "high"
      };
    }

    // Piper with retry
    const status = await withRetry(
      () => testPiperConnection(),
      { maxAttempts: 2, delayMs: 500, backoff: "linear" }
    );
    return {
      provider: "piper",
      connected: status.connected,
      error: status.error,
      latency: status.latency,
      quality: "standard"
    };
  } catch (error) {
    logger.error(`[TTS] Connection test failed for ${activeProvider}`, { error });
    return {
      provider: activeProvider,
      connected: false,
      error: error instanceof Error ? error.message : "Connection test failed",
      quality: activeProvider === "elevenlabs" ? "high" : "standard"
    };
  }
}

// Synthesize speech with automatic provider selection and fallback
export async function synthesizeTTS(
  text: string,
  options: UnifiedTTSOptions = {}
): Promise<ArrayBuffer | null> {
  const provider = options.provider || getCurrentProvider();

  try {
    if (provider === "elevenlabs") {
      logger.debug("[TTS] Attempting ElevenLabs synthesis");
      const elevenLabsOptions: ElevenLabsOptions = {
        voice_id: options.voiceId,
        model_id: options.modelId,
        stability: options.stability,
        similarity_boost: options.similarityBoost,
        style: options.style
      };

      const result = await withRetry(
        () => synthesizeElevenLabsSpeech(text, elevenLabsOptions),
        { maxAttempts: 2, delayMs: 1000, backoff: "exponential" }
      );

      if (result) {
        logger.debug("[TTS] ElevenLabs synthesis successful");
        return result;
      }

      // Fall back to Piper if ElevenLabs returns null
      logger.warn("[TTS] ElevenLabs returned null, falling back to Piper");
      return synthesizeSpeech(text, {
        voice: options.voice,
        speed: options.speed,
        pitch: options.pitch
      });
    }

    // Piper with retry
    logger.debug("[TTS] Attempting Piper synthesis");
    return await withRetry(
      () => synthesizeSpeech(text, {
        voice: options.voice,
        speed: options.speed,
        pitch: options.pitch
      }),
      { maxAttempts: 2, delayMs: 1000, backoff: "exponential" }
    );
  } catch (error) {
    logger.error(`[TTS] Synthesis failed for ${provider}`, { error });

    // Try fallback provider if primary fails
    if (provider === "elevenlabs") {
      try {
        logger.info("[TTS] Falling back to Piper after ElevenLabs failure");
        return await synthesizeSpeech(text, {
          voice: options.voice,
          speed: options.speed,
          pitch: options.pitch
        });
      } catch (fallbackError) {
        logger.error("[TTS] Fallback to Piper also failed", { fallbackError });
      }
    }

    return null;
  }
}

// Play audio with the appropriate player
export async function playTTSAudio(
  audioBuffer: ArrayBuffer,
  provider?: TTSProvider,
  onVisualization?: (data: Uint8Array) => void
): Promise<void> {
  const activeProvider = provider || getCurrentProvider();
  
  if (activeProvider === "elevenlabs") {
    const player = getElevenLabsPlayer();
    if (onVisualization) {
      player.setVisualizationCallback(onVisualization);
    }
    await player.play(audioBuffer);
  } else {
    const player = getAudioPlayer();
    await player.play(audioBuffer);
  }
}

// Speak text with automatic provider selection and visualization
export async function speakWithTTS(
  text: string,
  options: UnifiedTTSOptions = {},
  onVisualization?: (data: Uint8Array) => void
): Promise<boolean> {
  if (!text || text.trim().length === 0) {
    logger.warn("[TTS] Empty text provided, skipping synthesis");
    return false;
  }

  // Limit text length to prevent extremely long synthesis
  const maxLength = 5000;
  const truncatedText = text.length > maxLength ? text.slice(0, maxLength) + "..." : text;

  try {
    logger.debug(`[TTS] Speaking text (${truncatedText.length} chars)`);
    const audioBuffer = await synthesizeTTS(truncatedText, options);

    if (audioBuffer) {
      await playTTSAudio(audioBuffer, options.provider, onVisualization);
      logger.debug("[TTS] Playback started successfully");
      return true;
    }

    logger.warn("[TTS] No audio buffer returned from synthesis");
    return false;
  } catch (error) {
    logger.error("[TTS] Failed to speak text", { error });
    return false;
  }
}

// Stop current TTS playback
export function stopTTS(provider?: TTSProvider) {
  const activeProvider = provider || getCurrentProvider();
  
  if (activeProvider === "elevenlabs") {
    stopElevenLabsSpeech();
  } else {
    stopPiper();
  }
}

// Check if TTS is currently playing
export function isTTSPlaying(provider?: TTSProvider): boolean {
  const activeProvider = provider || getCurrentProvider();
  
  if (activeProvider === "elevenlabs") {
    return getElevenLabsPlayer().getIsPlaying();
  }
  
  // Piper doesn't expose playing state in current implementation
  return false;
}
