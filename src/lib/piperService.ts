// Piper TTS Service - Self-Hosted Text-to-Speech
import { loadConfig } from "./selfHostedConfig";
import { logger } from "./logger";
import { withRetry } from "./retry";

export interface TTSOptions {
  voice?: string;
  speed?: number;
  pitch?: number;
}

export interface TTSStatus {
  connected: boolean;
  voices?: string[];
  error?: string;
  latency?: number;
}

// Test Piper TTS connection
export async function testPiperConnection(): Promise<TTSStatus> {
  const config = loadConfig();
  const ttsUrl = config.speech.ttsUrl;

  if (!ttsUrl) {
    return { connected: false, error: "TTS URL not configured" };
  }

  const startTime = Date.now();

  try {
    // Try to get available voices or health check
    const response = await fetch(`${ttsUrl}/api/voices`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });

    if (response.ok) {
      const data = await response.json();
      return {
        connected: true,
        voices: Array.isArray(data) ? data : Object.keys(data),
        latency: Date.now() - startTime,
      };
    }

    // Fallback: try health endpoint
    const healthResponse = await fetch(`${ttsUrl}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(3000),
    });

    if (healthResponse.ok) {
      return {
        connected: true,
        latency: Date.now() - startTime,
      };
    }

    return { connected: false, error: `HTTP ${response.status}` };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Connection failed";
    return {
      connected: false,
      error: errorMessage.includes("timeout") ? "Connection timeout" : errorMessage,
    };
  }
}

// Synthesize speech using Piper with retry logic
export async function synthesizeSpeech(
  text: string,
  options?: TTSOptions
): Promise<ArrayBuffer | null> {
  const config = loadConfig();
  const ttsUrl = config.speech.ttsUrl;

  if (!ttsUrl) {
    logger.error("[Piper] TTS URL not configured");
    return null;
  }

  try {
    logger.debug(`[Piper] Synthesizing: "${text.substring(0, 50)}..."`);

    // Try with retry logic (2 attempts, exponential backoff)
    const result = await withRetry(
      async () => {
        // Piper HTTP API format (varies by implementation)
        // Common endpoints: /api/tts, /synthesize, /tts
        const response = await fetch(`${ttsUrl}/api/tts`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text,
            voice: options?.voice,
            speed: options?.speed ?? 1.0,
            pitch: options?.pitch ?? 1.0,
          }),
          signal: AbortSignal.timeout(30000),
        });

        if (!response.ok) {
          // Try alternative endpoint format
          logger.debug("[Piper] Primary endpoint failed, trying alternative");
          const altResponse = await fetch(`${ttsUrl}/synthesize`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ text }),
            signal: AbortSignal.timeout(30000),
          });

          if (!altResponse.ok) {
            throw new Error(`TTS synthesis failed: HTTP ${altResponse.status}`);
          }

          return await altResponse.arrayBuffer();
        }

        return await response.arrayBuffer();
      },
      {
        maxAttempts: 2,
        delayMs: 1000,
        backoff: "exponential",
        onRetry: (attempt, error) => {
          logger.warn(`[Piper] Retry attempt ${attempt}/2`, { error: error.message });
        },
      }
    );

    logger.debug("[Piper] Synthesis successful");
    return result;
  } catch (error) {
    logger.error("[Piper] Synthesis error after retries", { error });
    return null;
  }
}

// Synthesize speech with query parameter format (some Piper servers)
export async function synthesizeSpeechAlt(
  text: string,
  voice?: string
): Promise<ArrayBuffer | null> {
  const config = loadConfig();
  const ttsUrl = config.speech.ttsUrl;

  if (!ttsUrl) {
    console.error("[Piper] TTS URL not configured");
    return null;
  }

  try {
    const params = new URLSearchParams({ text });
    if (voice) params.append("voice", voice);

    const response = await fetch(`${ttsUrl}/api/tts?${params}`, {
      method: "GET",
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`TTS synthesis failed: ${response.status}`);
    }

    return await response.arrayBuffer();
  } catch (error) {
    console.error("[Piper] Synthesis error:", error);
    return null;
  }
}

// Audio playback manager
class AudioPlayer {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private queue: ArrayBuffer[] = [];
  private isPlaying: boolean = false;

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    return this.audioContext;
  }

  async play(audioBuffer: ArrayBuffer): Promise<void> {
    this.queue.push(audioBuffer);
    if (!this.isPlaying) {
      await this.processQueue();
    }
  }

  private async processQueue(): Promise<void> {
    if (this.queue.length === 0) {
      this.isPlaying = false;
      return;
    }

    this.isPlaying = true;
    const buffer = this.queue.shift()!;

    try {
      const context = this.getContext();
      const audioBuffer = await context.decodeAudioData(buffer.slice(0));

      this.currentSource = context.createBufferSource();
      this.currentSource.buffer = audioBuffer;
      this.currentSource.connect(context.destination);

      this.currentSource.onended = () => {
        this.processQueue();
      };

      this.currentSource.start();
    } catch (error) {
      console.error("[AudioPlayer] Playback error:", error);
      this.processQueue();
    }
  }

  stop(): void {
    if (this.currentSource) {
      try {
        this.currentSource.stop();
      } catch {
        // Already stopped
      }
      this.currentSource = null;
    }
    this.queue = [];
    this.isPlaying = false;
  }

  setVolume(volume: number): void {
    // Volume control would require a GainNode
    // For now, just log the request
    logger.debug(`[AudioPlayer] Volume set to ${volume}`);
  }
}

// Singleton audio player
let audioPlayerInstance: AudioPlayer | null = null;

export function getAudioPlayer(): AudioPlayer {
  if (!audioPlayerInstance) {
    audioPlayerInstance = new AudioPlayer();
  }
  return audioPlayerInstance;
}

// Convenience function: synthesize and play
export async function speakText(
  text: string,
  options?: TTSOptions
): Promise<boolean> {
  const audioBuffer = await synthesizeSpeech(text, options);
  
  if (!audioBuffer) {
    // Try alternative synthesis method
    const altBuffer = await synthesizeSpeechAlt(text, options?.voice);
    if (!altBuffer) {
      console.error("[Piper] Failed to synthesize speech");
      return false;
    }
    
    const player = getAudioPlayer();
    await player.play(altBuffer);
    return true;
  }

  const player = getAudioPlayer();
  await player.play(audioBuffer);
  return true;
}

// Stop any ongoing speech
export function stopSpeaking(): void {
  const player = getAudioPlayer();
  player.stop();
}
