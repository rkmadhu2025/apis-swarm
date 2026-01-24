/**
 * Streaming Text-to-Speech Service
 * Real-time audio generation and playback
 *
 * Supports:
 * - ElevenLabs WebSocket Streaming (ultra-low latency)
 * - Audio chunk buffering and smooth playback
 * - Voice interruption handling
 *
 * Flow:
 * 1. Connect to ElevenLabs WebSocket
 * 2. Send text chunks as they arrive from LLM
 * 3. Receive audio chunks immediately
 * 4. Queue and play audio smoothly
 * 5. Handle interruptions
 */

import { logger } from "./logger";

export interface StreamingTTSConfig {
  /** ElevenLabs API key */
  apiKey?: string;

  /** Voice ID to use */
  voiceId?: string;

  /** Model ID (eleven_turbo_v2 recommended for streaming) */
  modelId?: string;

  /** Voice settings */
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSpeakerBoost?: boolean;

  /** Output format */
  outputFormat?: 'mp3_44100_128' | 'pcm_16000' | 'pcm_22050' | 'pcm_24000';
}

export interface StreamingTTSCallbacks {
  /** Called when audio chunk is ready */
  onAudioChunk?: (chunk: ArrayBuffer) => void;

  /** Called when synthesis starts */
  onStart?: () => void;

  /** Called when synthesis completes */
  onComplete?: () => void;

  /** Called on error */
  onError?: (error: Error) => void;

  /** Called when connection opens */
  onOpen?: () => void;

  /** Called when connection closes */
  onClose?: () => void;
}

/**
 * Streaming TTS Client
 * Handles real-time audio generation via WebSocket
 */
export class StreamingTTSClient {
  private config: Required<Omit<StreamingTTSConfig, 'apiKey'>> & { apiKey?: string };
  private callbacks: StreamingTTSCallbacks;

  private ws: WebSocket | null = null;
  private isConnected: boolean = false;
  private isGenerating: boolean = false;
  private textQueue: string[] = [];

  // Default high-quality voice (Rachel)
  private static readonly DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM";

  constructor(config: StreamingTTSConfig = {}, callbacks: StreamingTTSCallbacks = {}) {
    this.config = {
      apiKey: config.apiKey || import.meta.env.VITE_ELEVENLABS_API_KEY,
      voiceId: config.voiceId ?? StreamingTTSClient.DEFAULT_VOICE_ID,
      modelId: config.modelId ?? 'eleven_turbo_v2',  // Optimized for low latency
      stability: config.stability ?? 0.5,
      similarityBoost: config.similarityBoost ?? 0.75,
      style: config.style ?? 0.0,
      useSpeakerBoost: config.useSpeakerBoost ?? true,
      outputFormat: config.outputFormat ?? 'mp3_44100_128',
    };

    this.callbacks = callbacks;
  }

  /**
   * Start streaming TTS session
   */
  async start(): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error("ElevenLabs API key required. Set VITE_ELEVENLABS_API_KEY.");
    }

    logger.debug("[StreamingTTS] Starting WebSocket connection", {
      voiceId: this.config.voiceId,
      model: this.config.modelId,
    });

    this.textQueue = [];

    const wsUrl = `wss://api.elevenlabs.io/v1/text-to-speech/${this.config.voiceId}/stream-input?model_id=${this.config.modelId}&output_format=${this.config.outputFormat}`;

    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        logger.debug("[StreamingTTS] WebSocket connected");

        // Send initialization message with API key and settings
        const initMessage = {
          text: " ",  // Empty text to start
          voice_settings: {
            stability: this.config.stability,
            similarity_boost: this.config.similarityBoost,
            style: this.config.style,
            use_speaker_boost: this.config.useSpeakerBoost,
          },
          xi_api_key: this.config.apiKey,
        };

        this.ws!.send(JSON.stringify(initMessage));

        this.isConnected = true;
        this.callbacks.onOpen?.();

        // Send any queued text
        this.flushTextQueue();

        resolve();
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.audio) {
            // Audio chunk received (base64 encoded)
            const audioData = this.base64ToArrayBuffer(data.audio);
            this.callbacks.onAudioChunk?.(audioData);

            logger.debug("[StreamingTTS] Audio chunk received", {
              size: audioData.byteLength,
            });
          }

          if (data.isFinal) {
            logger.debug("[StreamingTTS] Synthesis complete");
            this.isGenerating = false;
            this.callbacks.onComplete?.();
          }

          if (data.normalizedAlignment) {
            // Alignment data (for lip-sync, etc.) - optional
            logger.debug("[StreamingTTS] Alignment data received");
          }
        } catch (error) {
          logger.error("[StreamingTTS] Failed to parse message", { error });
        }
      };

      this.ws.onerror = (event) => {
        logger.error("[StreamingTTS] WebSocket error", event);
        this.callbacks.onError?.(new Error("WebSocket connection error"));
        reject(new Error("WebSocket connection error"));
      };

      this.ws.onclose = (event) => {
        logger.debug("[StreamingTTS] WebSocket closed", {
          code: event.code,
          reason: event.reason,
        });
        this.isConnected = false;
        this.callbacks.onClose?.();
      };
    });
  }

  /**
   * Send text for synthesis
   * Text can be sent incrementally as it arrives from LLM
   */
  sendText(text: string, flush: boolean = false): void {
    if (!text || text.trim().length === 0) {
      return;
    }

    if (!this.isConnected || !this.ws) {
      // Queue text if not connected yet
      this.textQueue.push(text);
      logger.debug("[StreamingTTS] Text queued (not connected)", {
        text: text.substring(0, 30),
      });
      return;
    }

    if (!this.isGenerating) {
      this.isGenerating = true;
      this.callbacks.onStart?.();
    }

    const message = {
      text: text,
      try_trigger_generation: flush,  // Generate audio immediately if true
    };

    this.ws.send(JSON.stringify(message));

    logger.debug("[StreamingTTS] Text sent", {
      text: text.substring(0, 50),
      flush,
    });
  }

  /**
   * Finish synthesis (no more text coming)
   */
  finish(): void {
    if (!this.ws || !this.isConnected) {
      return;
    }

    logger.debug("[StreamingTTS] Finishing synthesis");

    // Send empty text to signal completion
    const message = {
      text: "",
    };

    this.ws.send(JSON.stringify(message));
  }

  /**
   * Stop synthesis and close connection
   */
  async stop(): Promise<void> {
    logger.debug("[StreamingTTS] Stopping");

    if (this.ws) {
      this.finish();

      // Wait a bit for final audio chunks
      await new Promise(resolve => setTimeout(resolve, 100));

      this.ws.close();
      this.ws = null;
    }

    this.isConnected = false;
    this.isGenerating = false;
    this.textQueue = [];
  }

  /**
   * Flush queued text
   */
  private flushTextQueue(): void {
    if (this.textQueue.length === 0) return;

    logger.debug("[StreamingTTS] Flushing text queue", {
      count: this.textQueue.length,
    });

    for (const text of this.textQueue) {
      this.sendText(text);
    }

    this.textQueue = [];
  }

  /**
   * Convert base64 to ArrayBuffer
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);

    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    return bytes.buffer;
  }

  /**
   * Check if connected
   */
  isActive(): boolean {
    return this.isConnected;
  }

  /**
   * Check if currently generating
   */
  isPlaying(): boolean {
    return this.isGenerating;
  }
}

/**
 * Audio Playback Queue
 * Manages smooth playback of audio chunks
 */
export class AudioPlaybackQueue {
  private queue: ArrayBuffer[] = [];
  private isPlaying: boolean = false;
  private currentAudio: HTMLAudioElement | null = null;
  private audioContext: AudioContext | null = null;
  private sourceNodes: AudioBufferSourceNode[] = [];
  private onComplete?: () => void;
  private onError?: (error: Error) => void;

  constructor(callbacks: { onComplete?: () => void; onError?: (error: Error) => void } = {}) {
    this.onComplete = callbacks.onComplete;
    this.onError = callbacks.onError;
  }

  /**
   * Add audio chunk to queue and start playback if not already playing
   */
  async enqueue(audioData: ArrayBuffer): Promise<void> {
    this.queue.push(audioData);

    logger.debug("[AudioQueue] Chunk enqueued", {
      queueSize: this.queue.length,
      chunkSize: audioData.byteLength,
    });

    if (!this.isPlaying) {
      await this.playNext();
    }
  }

  /**
   * Play next audio chunk from queue
   */
  private async playNext(): Promise<void> {
    if (this.queue.length === 0) {
      this.isPlaying = false;
      logger.debug("[AudioQueue] Queue empty, playback complete");
      this.onComplete?.();
      return;
    }

    this.isPlaying = true;
    const audioData = this.queue.shift()!;

    try {
      // Create audio element
      const blob = new Blob([audioData], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);

      this.currentAudio = new Audio(url);

      this.currentAudio.onended = () => {
        URL.revokeObjectURL(url);
        this.playNext();  // Play next chunk
      };

      this.currentAudio.onerror = (error) => {
        logger.error("[AudioQueue] Playback error", { error });
        URL.revokeObjectURL(url);
        this.onError?.(new Error("Audio playback failed"));
        this.isPlaying = false;
      };

      await this.currentAudio.play();

      logger.debug("[AudioQueue] Playing chunk", {
        remaining: this.queue.length,
      });
    } catch (error) {
      logger.error("[AudioQueue] Failed to play chunk", { error });
      this.onError?.(error instanceof Error ? error : new Error("Playback failed"));
      this.isPlaying = false;
    }
  }

  /**
   * Stop playback and clear queue
   */
  stop(): void {
    logger.debug("[AudioQueue] Stopping playback");

    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }

    // Stop all source nodes
    for (const node of this.sourceNodes) {
      try {
        node.stop();
      } catch (e) {
        // Already stopped
      }
    }
    this.sourceNodes = [];

    this.queue = [];
    this.isPlaying = false;
  }

  /**
   * Check if currently playing
   */
  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Get queue size
   */
  getQueueSize(): number {
    return this.queue.length;
  }

  /**
   * Clear queue without stopping current playback
   */
  clear(): void {
    this.queue = [];
    logger.debug("[AudioQueue] Queue cleared");
  }
}

/**
 * Singleton instances
 */
let ttsInstance: StreamingTTSClient | null = null;
let audioQueueInstance: AudioPlaybackQueue | null = null;

/**
 * Get or create streaming TTS singleton
 */
export function getStreamingTTS(
  config?: StreamingTTSConfig,
  callbacks?: StreamingTTSCallbacks
): StreamingTTSClient {
  if (!ttsInstance || config || callbacks) {
    ttsInstance = new StreamingTTSClient(config, callbacks);
  }
  return ttsInstance;
}

/**
 * Get or create audio queue singleton
 */
export function getAudioQueue(
  callbacks?: { onComplete?: () => void; onError?: (error: Error) => void }
): AudioPlaybackQueue {
  if (!audioQueueInstance || callbacks) {
    audioQueueInstance = new AudioPlaybackQueue(callbacks);
  }
  return audioQueueInstance;
}

/**
 * Destroy singletons
 */
export function destroyStreamingTTS(): void {
  if (ttsInstance) {
    if (ttsInstance.isActive()) {
      ttsInstance.stop();
    }
    ttsInstance = null;
  }

  if (audioQueueInstance) {
    audioQueueInstance.stop();
    audioQueueInstance = null;
  }
}
