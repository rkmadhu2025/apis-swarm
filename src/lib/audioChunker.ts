/**
 * Audio Chunker Service
 * Splits continuous audio stream into small chunks for real-time processing
 *
 * Use case: Send audio to STT in real-time instead of waiting for full recording
 *
 * Flow:
 * 1. Capture audio from microphone (continuous stream)
 * 2. Split into chunks (100-200ms each)
 * 3. Convert to format suitable for STT (WAV/WebM)
 * 4. Send chunk to streaming STT service
 * 5. Receive partial transcription
 * 6. Repeat until speech ends
 */

import { logger } from "./logger";

export interface AudioChunk {
  /** Audio data as Blob */
  data: Blob;

  /** Chunk sequence number */
  sequence: number;

  /** Timestamp when chunk was created */
  timestamp: number;

  /** Duration of the chunk in milliseconds */
  durationMs: number;

  /** Whether this is the final chunk */
  isFinal?: boolean;
}

export interface ChunkerConfig {
  /**
   * Chunk duration in milliseconds
   * Smaller = lower latency, more overhead
   * Larger = higher latency, less overhead
   * Default: 200ms (good balance for streaming STT)
   */
  chunkDurationMs?: number;

  /**
   * Sample rate for audio
   * Default: 16000Hz (16kHz - optimal for speech)
   */
  sampleRate?: number;

  /**
   * MIME type for audio chunks
   * Options: 'audio/webm', 'audio/webm;codecs=opus', 'audio/wav'
   * Default: 'audio/webm;codecs=opus'
   */
  mimeType?: string;

  /**
   * Number of audio channels
   * 1 = mono (recommended for speech)
   * 2 = stereo
   * Default: 1
   */
  channels?: number;
}

export interface ChunkerCallbacks {
  /** Called when a new audio chunk is ready */
  onChunk?: (chunk: AudioChunk) => void;

  /** Called when chunking is complete */
  onComplete?: () => void;

  /** Called on error */
  onError?: (error: Error) => void;
}

/**
 * Real-time Audio Chunker
 * Captures audio and splits into small chunks for streaming processing
 */
export class AudioChunker {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private sequence: number = 0;
  private chunkStartTime: number = 0;
  private isRecording: boolean = false;

  private config: Required<ChunkerConfig>;
  private callbacks: ChunkerCallbacks;

  constructor(config: ChunkerConfig = {}, callbacks: ChunkerCallbacks = {}) {
    this.config = {
      chunkDurationMs: config.chunkDurationMs ?? 200,
      sampleRate: config.sampleRate ?? 16000,
      mimeType: config.mimeType ?? 'audio/webm;codecs=opus',
      channels: config.channels ?? 1,
    };

    this.callbacks = callbacks;
  }

  /**
   * Start chunking audio from microphone
   */
  async start(): Promise<void> {
    try {
      logger.debug("[AudioChunker] Starting audio chunking", {
        chunkDuration: this.config.chunkDurationMs,
        sampleRate: this.config.sampleRate,
      });

      // Request microphone access
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: this.config.sampleRate,
          channelCount: this.config.channels,
        },
      });

      // Determine supported MIME type
      let mimeType = this.config.mimeType;
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        logger.warn(`[AudioChunker] ${mimeType} not supported, trying fallbacks`);

        const fallbacks = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/ogg;codecs=opus',
          'audio/mp4',
        ];

        for (const fallback of fallbacks) {
          if (MediaRecorder.isTypeSupported(fallback)) {
            mimeType = fallback;
            logger.debug(`[AudioChunker] Using fallback MIME type: ${mimeType}`);
            break;
          }
        }
      }

      // Create MediaRecorder with chunking support
      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType,
        audioBitsPerSecond: 16000, // 16kbps for speech (good quality, small size)
      });

      // Set up event handlers
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.handleChunk(event.data);
        }
      };

      this.mediaRecorder.onerror = (event) => {
        logger.error("[AudioChunker] MediaRecorder error", event);
        this.callbacks.onError?.(new Error("MediaRecorder error"));
      };

      this.mediaRecorder.onstop = () => {
        logger.debug("[AudioChunker] Recording stopped");
        this.callbacks.onComplete?.();
      };

      // Start recording with timeslice = chunk duration
      // This triggers ondataavailable every N milliseconds
      this.sequence = 0;
      this.chunkStartTime = Date.now();
      this.mediaRecorder.start(this.config.chunkDurationMs);
      this.isRecording = true;

      logger.debug("[AudioChunker] Audio chunking started successfully");
    } catch (error) {
      logger.error("[AudioChunker] Failed to start chunking", { error });
      this.callbacks.onError?.(
        error instanceof Error ? error : new Error("Failed to start audio chunking")
      );
      throw error;
    }
  }

  /**
   * Stop chunking and send final chunk
   */
  async stop(): Promise<void> {
    logger.debug("[AudioChunker] Stopping audio chunking");

    if (!this.isRecording) {
      logger.warn("[AudioChunker] Not currently recording");
      return;
    }

    this.isRecording = false;

    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      // Stop MediaRecorder (will trigger ondataavailable one last time)
      this.mediaRecorder.stop();
    }

    // Release microphone stream
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    this.mediaRecorder = null;
    logger.debug("[AudioChunker] Audio chunking stopped");
  }

  /**
   * Handle new audio chunk from MediaRecorder
   */
  private handleChunk(blob: Blob): void {
    const now = Date.now();
    const actualDuration = now - this.chunkStartTime;
    this.chunkStartTime = now;

    const chunk: AudioChunk = {
      data: blob,
      sequence: this.sequence++,
      timestamp: now,
      durationMs: actualDuration,
      isFinal: this.mediaRecorder?.state === "inactive",
    };

    logger.debug("[AudioChunker] Chunk ready", {
      sequence: chunk.sequence,
      size: blob.size,
      duration: actualDuration,
      isFinal: chunk.isFinal,
    });

    // Notify callback
    this.callbacks.onChunk?.(chunk);
  }

  /**
   * Check if currently recording
   */
  public isActive(): boolean {
    return this.isRecording;
  }

  /**
   * Get audio stream (for visualization or other processing)
   */
  public getStream(): MediaStream | null {
    return this.stream;
  }

  /**
   * Update configuration (will apply to next start())
   */
  public updateConfig(config: Partial<ChunkerConfig>): void {
    if (config.chunkDurationMs !== undefined) {
      this.config.chunkDurationMs = config.chunkDurationMs;
    }
    if (config.sampleRate !== undefined) {
      this.config.sampleRate = config.sampleRate;
    }
    if (config.mimeType !== undefined) {
      this.config.mimeType = config.mimeType;
    }
    if (config.channels !== undefined) {
      this.config.channels = config.channels;
    }
    logger.debug("[AudioChunker] Configuration updated", this.config);
  }

  /**
   * Get current configuration
   */
  public getConfig(): Required<ChunkerConfig> {
    return { ...this.config };
  }
}

/**
 * Convert audio chunk to WAV format for better compatibility
 * Some STT services prefer WAV over WebM
 */
export async function convertChunkToWAV(
  chunk: AudioChunk,
  sampleRate: number = 16000
): Promise<Blob> {
  try {
    // Decode audio data
    const audioContext = new AudioContext({ sampleRate });
    const arrayBuffer = await chunk.data.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    // Get audio samples
    const samples = audioBuffer.getChannelData(0); // Mono
    const wavBuffer = createWAVBuffer(samples, sampleRate);

    await audioContext.close();

    return new Blob([wavBuffer], { type: 'audio/wav' });
  } catch (error) {
    logger.error("[AudioChunker] Failed to convert to WAV", { error });
    // Return original blob if conversion fails
    return chunk.data;
  }
}

/**
 * Create WAV file buffer from PCM samples
 */
function createWAVBuffer(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, 1, true); // NumChannels (1 for mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  // Write PCM samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
    offset += 2;
  }

  return buffer;
}

function writeString(view: DataView, offset: number, string: string): void {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Combine multiple audio chunks into a single blob
 * Useful for fallback to batch processing
 */
export function combineChunks(chunks: AudioChunk[]): Blob {
  const blobs = chunks.map(chunk => chunk.data);
  return new Blob(blobs, { type: chunks[0]?.data.type || 'audio/webm' });
}

/**
 * Calculate total duration of chunks
 */
export function getTotalDuration(chunks: AudioChunk[]): number {
  return chunks.reduce((sum, chunk) => sum + chunk.durationMs, 0);
}

/**
 * Singleton instance for global access
 */
let chunkerInstance: AudioChunker | null = null;

/**
 * Get or create audio chunker singleton
 */
export function getAudioChunker(
  config?: ChunkerConfig,
  callbacks?: ChunkerCallbacks
): AudioChunker {
  if (!chunkerInstance || config || callbacks) {
    chunkerInstance = new AudioChunker(config, callbacks);
  }
  return chunkerInstance;
}

/**
 * Destroy audio chunker singleton
 */
export function destroyAudioChunker(): void {
  if (chunkerInstance) {
    if (chunkerInstance.isActive()) {
      chunkerInstance.stop();
    }
    chunkerInstance = null;
  }
}
