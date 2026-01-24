/**
 * Streaming Speech-to-Text Service
 * Real-time transcription with chunked audio processing
 *
 * Supports:
 * - Whisper (self-hosted) via HTTP streaming
 * - Deepgram WebSocket API (cloud, low latency)
 * - AssemblyAI WebSocket API (cloud, high accuracy)
 *
 * Flow:
 * 1. Connect to STT service (WebSocket or HTTP)
 * 2. Send audio chunks as they arrive (100-200ms each)
 * 3. Receive partial transcriptions in real-time
 * 4. Combine partial transcripts into final text
 */

import { logger } from "./logger";
import { loadConfig } from "./selfHostedConfig";
import type { AudioChunk } from "./audioChunker";

export interface StreamingTranscription {
  /** Current transcription text */
  text: string;

  /** Whether this is a final transcription */
  isFinal: boolean;

  /** Confidence score (0.0 - 1.0) */
  confidence?: number;

  /** Detected language */
  language?: string;

  /** Timestamp when transcription was received */
  timestamp: number;
}

export interface StreamingSTTConfig {
  /** STT provider: 'whisper', 'deepgram', 'assemblyai' */
  provider?: 'whisper' | 'deepgram' | 'assemblyai';

  /** API endpoint URL */
  endpoint?: string;

  /** API key (for cloud providers) */
  apiKey?: string;

  /** Language code (e.g., 'en', 'es', 'fr') */
  language?: string;

  /** Model to use */
  model?: string;

  /** Enable interim results (partial transcriptions) */
  interimResults?: boolean;

  /** Automatically punctuate transcriptions */
  punctuate?: boolean;
}

export interface StreamingSTTCallbacks {
  /** Called when a partial transcription is received */
  onTranscription?: (transcription: StreamingTranscription) => void;

  /** Called when transcription stream ends */
  onEnd?: (finalText: string) => void;

  /** Called on error */
  onError?: (error: Error) => void;

  /** Called when connection opens */
  onOpen?: () => void;

  /** Called when connection closes */
  onClose?: () => void;
}

/**
 * Streaming STT Client
 * Handles real-time transcription with chunked audio
 */
export class StreamingSTTClient {
  private config: Required<Omit<StreamingSTTConfig, 'apiKey'>> & { apiKey?: string };
  private callbacks: StreamingSTTCallbacks;

  private ws: WebSocket | null = null;
  private isConnected: boolean = false;
  private accumulatedText: string = "";
  private chunkQueue: AudioChunk[] = [];

  constructor(config: StreamingSTTConfig = {}, callbacks: StreamingSTTCallbacks = {}) {
    const appConfig = loadConfig();

    this.config = {
      provider: config.provider ?? 'whisper',
      endpoint: config.endpoint ?? appConfig.speech.sttUrl ?? 'http://localhost:9000',
      apiKey: config.apiKey,
      language: config.language ?? 'en',
      model: config.model ?? 'base',
      interimResults: config.interimResults ?? true,
      punctuate: config.punctuate ?? true,
    };

    this.callbacks = callbacks;
  }

  /**
   * Start streaming transcription session
   */
  async start(): Promise<void> {
    logger.debug("[StreamingSTT] Starting streaming session", {
      provider: this.config.provider,
      endpoint: this.config.endpoint,
    });

    this.accumulatedText = "";
    this.chunkQueue = [];

    switch (this.config.provider) {
      case 'deepgram':
        await this.startDeepgram();
        break;
      case 'assemblyai':
        await this.startAssemblyAI();
        break;
      case 'whisper':
      default:
        await this.startWhisper();
        break;
    }
  }

  /**
   * Send audio chunk for transcription
   */
  async sendChunk(chunk: AudioChunk): Promise<void> {
    if (!this.isConnected) {
      // Queue chunks if not connected yet
      this.chunkQueue.push(chunk);
      logger.debug("[StreamingSTT] Queued chunk (not connected yet)", {
        sequence: chunk.sequence,
      });
      return;
    }

    try {
      switch (this.config.provider) {
        case 'deepgram':
        case 'assemblyai':
          await this.sendChunkWebSocket(chunk);
          break;
        case 'whisper':
        default:
          await this.sendChunkHTTP(chunk);
          break;
      }
    } catch (error) {
      logger.error("[StreamingSTT] Failed to send chunk", { error });
      this.callbacks.onError?.(
        error instanceof Error ? error : new Error("Failed to send audio chunk")
      );
    }
  }

  /**
   * End streaming session
   */
  async end(): Promise<void> {
    logger.debug("[StreamingSTT] Ending streaming session");

    if (this.ws) {
      // Send close message
      if (this.config.provider === 'deepgram') {
        this.ws.send(JSON.stringify({ type: 'CloseStream' }));
      } else if (this.config.provider === 'assemblyai') {
        this.ws.send(JSON.stringify({ terminate_session: true }));
      }

      this.ws.close();
      this.ws = null;
    }

    this.isConnected = false;

    // Notify final transcription
    if (this.accumulatedText) {
      this.callbacks.onEnd?.(this.accumulatedText);
    }
  }

  /**
   * Start Deepgram WebSocket streaming
   */
  private async startDeepgram(): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error("Deepgram API key required");
    }

    const wsUrl = `wss://api.deepgram.com/v1/listen?model=${this.config.model}&language=${this.config.language}&punctuate=${this.config.punctuate}&interim_results=${this.config.interimResults}`;

    this.ws = new WebSocket(wsUrl, ['token', this.config.apiKey]);

    this.ws.onopen = () => {
      logger.debug("[StreamingSTT] Deepgram WebSocket opened");
      this.isConnected = true;
      this.callbacks.onOpen?.();

      // Send queued chunks
      this.flushChunkQueue();
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'Results') {
          const transcript = data.channel?.alternatives?.[0]?.transcript;
          const isFinal = data.is_final === true;
          const confidence = data.channel?.alternatives?.[0]?.confidence;

          if (transcript) {
            if (isFinal) {
              this.accumulatedText += transcript + " ";
            }

            this.callbacks.onTranscription?.({
              text: isFinal ? this.accumulatedText.trim() : transcript,
              isFinal,
              confidence,
              language: this.config.language,
              timestamp: Date.now(),
            });
          }
        }
      } catch (error) {
        logger.error("[StreamingSTT] Failed to parse Deepgram message", { error });
      }
    };

    this.ws.onerror = (event) => {
      logger.error("[StreamingSTT] Deepgram WebSocket error", event);
      this.callbacks.onError?.(new Error("Deepgram connection error"));
    };

    this.ws.onclose = () => {
      logger.debug("[StreamingSTT] Deepgram WebSocket closed");
      this.isConnected = false;
      this.callbacks.onClose?.();
    };
  }

  /**
   * Start AssemblyAI WebSocket streaming
   */
  private async startAssemblyAI(): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error("AssemblyAI API key required");
    }

    // First, create a temporary token
    const tokenResponse = await fetch('https://api.assemblyai.com/v2/realtime/token', {
      method: 'POST',
      headers: {
        'authorization': this.config.apiKey,
      },
      body: JSON.stringify({ expires_in: 3600 }),
    });

    const { token } = await tokenResponse.json();

    const wsUrl = `wss://api.assemblyai.com/v2/realtime/ws?sample_rate=16000&token=${token}`;

    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      logger.debug("[StreamingSTT] AssemblyAI WebSocket opened");
      this.isConnected = true;
      this.callbacks.onOpen?.();
      this.flushChunkQueue();
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.message_type === 'PartialTranscript' || data.message_type === 'FinalTranscript') {
          const isFinal = data.message_type === 'FinalTranscript';
          const transcript = data.text;
          const confidence = data.confidence;

          if (transcript) {
            if (isFinal) {
              this.accumulatedText += transcript + " ";
            }

            this.callbacks.onTranscription?.({
              text: isFinal ? this.accumulatedText.trim() : transcript,
              isFinal,
              confidence,
              timestamp: Date.now(),
            });
          }
        }
      } catch (error) {
        logger.error("[StreamingSTT] Failed to parse AssemblyAI message", { error });
      }
    };

    this.ws.onerror = (event) => {
      logger.error("[StreamingSTT] AssemblyAI WebSocket error", event);
      this.callbacks.onError?.(new Error("AssemblyAI connection error"));
    };

    this.ws.onclose = () => {
      logger.debug("[StreamingSTT] AssemblyAI WebSocket closed");
      this.isConnected = false;
      this.callbacks.onClose?.();
    };
  }

  /**
   * Start Whisper HTTP streaming (self-hosted)
   * Note: Whisper doesn't have native WebSocket support,
   * so we use HTTP chunking with polling
   */
  private async startWhisper(): Promise<void> {
    logger.debug("[StreamingSTT] Starting Whisper HTTP streaming");
    this.isConnected = true;
    this.callbacks.onOpen?.();
    this.flushChunkQueue();
  }

  /**
   * Send chunk via WebSocket (Deepgram/AssemblyAI)
   */
  private async sendChunkWebSocket(chunk: AudioChunk): Promise<void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      logger.warn("[StreamingSTT] WebSocket not ready, queuing chunk");
      this.chunkQueue.push(chunk);
      return;
    }

    // Convert blob to base64 for WebSocket transmission
    const arrayBuffer = await chunk.data.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(arrayBuffer).reduce(
        (data, byte) => data + String.fromCharCode(byte),
        ''
      )
    );

    if (this.config.provider === 'deepgram') {
      // Deepgram expects raw audio data
      this.ws.send(arrayBuffer);
    } else if (this.config.provider === 'assemblyai') {
      // AssemblyAI expects JSON with base64 audio
      this.ws.send(JSON.stringify({
        audio_data: base64,
      }));
    }

    logger.debug("[StreamingSTT] Sent chunk via WebSocket", {
      sequence: chunk.sequence,
      size: chunk.data.size,
    });
  }

  /**
   * Send chunk via HTTP (Whisper)
   * Uses smaller chunks sent to /asr endpoint
   * API expects: audio_file (form), language/output as query params
   */
  private async sendChunkHTTP(chunk: AudioChunk): Promise<void> {
    try {
      const formData = new FormData();
      // Whisper API expects 'audio_file' field name
      formData.append('audio_file', chunk.data, 'audio.webm');

      // Build URL with query parameters (not form data)
      const params = new URLSearchParams({
        language: this.config.language,
        output: 'json',
        task: 'transcribe',
        encode: 'true',
      });

      const response = await fetch(`${this.config.endpoint}/asr?${params}`, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const transcript = data.text || '';

      if (transcript && transcript.trim()) {
        this.accumulatedText += transcript + " ";

        this.callbacks.onTranscription?.({
          text: this.accumulatedText.trim(),
          isFinal: chunk.isFinal || false,
          language: data.language || this.config.language,
          timestamp: Date.now(),
        });
      }

      logger.debug("[StreamingSTT] Received transcription from Whisper", {
        sequence: chunk.sequence,
        text: transcript,
      });
    } catch (error) {
      logger.error("[StreamingSTT] Whisper HTTP request failed", { error });
      throw error;
    }
  }

  /**
   * Flush queued chunks
   */
  private async flushChunkQueue(): Promise<void> {
    if (this.chunkQueue.length === 0) return;

    logger.debug("[StreamingSTT] Flushing chunk queue", {
      count: this.chunkQueue.length,
    });

    for (const chunk of this.chunkQueue) {
      await this.sendChunk(chunk);
    }

    this.chunkQueue = [];
  }

  /**
   * Check if connected
   */
  public isActive(): boolean {
    return this.isConnected;
  }

  /**
   * Get accumulated text
   */
  public getText(): string {
    return this.accumulatedText.trim();
  }

  /**
   * Clear accumulated text
   */
  public clearText(): void {
    this.accumulatedText = "";
  }
}

/**
 * Singleton instance
 */
let sttInstance: StreamingSTTClient | null = null;

/**
 * Get or create streaming STT singleton
 */
export function getStreamingSTT(
  config?: StreamingSTTConfig,
  callbacks?: StreamingSTTCallbacks
): StreamingSTTClient {
  if (!sttInstance || config || callbacks) {
    sttInstance = new StreamingSTTClient(config, callbacks);
  }
  return sttInstance;
}

/**
 * Destroy streaming STT singleton
 */
export function destroyStreamingSTT(): void {
  if (sttInstance) {
    if (sttInstance.isActive()) {
      sttInstance.end();
    }
    sttInstance = null;
  }
}
