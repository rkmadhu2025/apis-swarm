/**
 * Voice Activity Detection (VAD) Service
 * Automatically detects when user starts/stops speaking
 * Uses Web Audio API for real-time audio analysis
 *
 * Algorithm:
 * 1. Calculate RMS (Root Mean Square) energy from audio samples
 * 2. Compare against threshold
 * 3. Speech start: Energy > threshold
 * 4. Speech end: Energy < threshold for MIN_SILENCE_DURATION
 */

import { logger } from "./logger";

export interface VADConfig {
  /**
   * Energy threshold for speech detection (0.0 - 1.0)
   * Lower = more sensitive (may trigger on background noise)
   * Higher = less sensitive (may miss quiet speech)
   * Default: 0.015 (good balance)
   */
  energyThreshold?: number;

  /**
   * Minimum silence duration (ms) before considering speech ended
   * Default: 500ms (half second of silence)
   */
  minSilenceDuration?: number;

  /**
   * Minimum speech duration (ms) before triggering onSpeechStart
   * Prevents false triggers from brief noises
   * Default: 300ms
   */
  minSpeechDuration?: number;

  /**
   * Sample rate for audio processing
   * Default: 16000Hz (16kHz - good for speech)
   */
  sampleRate?: number;

  /**
   * FFT size for frequency analysis
   * Must be power of 2: 256, 512, 1024, 2048, 4096, 8192
   * Larger = better frequency resolution, higher latency
   * Default: 2048
   */
  fftSize?: number;
}

export interface VADCallbacks {
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onVolumeChange?: (volume: number) => void;  // 0.0 - 1.0
  onError?: (error: Error) => void;
}

export class VoiceActivityDetector {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;

  private isSpeaking: boolean = false;
  private silenceStart: number | null = null;
  private speechStart: number | null = null;
  private animationFrameId: number | null = null;

  private config: Required<VADConfig>;
  private callbacks: VADCallbacks;

  // Audio data buffer
  private dataArray: Float32Array | null = null;

  constructor(config: VADConfig = {}, callbacks: VADCallbacks = {}) {
    this.config = {
      energyThreshold: config.energyThreshold ?? 0.015,
      minSilenceDuration: config.minSilenceDuration ?? 500,
      minSpeechDuration: config.minSpeechDuration ?? 300,
      sampleRate: config.sampleRate ?? 16000,
      fftSize: config.fftSize ?? 2048,
    };

    this.callbacks = callbacks;
  }

  /**
   * Start Voice Activity Detection
   * Requests microphone permission and begins monitoring
   */
  async start(): Promise<void> {
    try {
      logger.debug("[VAD] Starting voice activity detection");

      // Request microphone access
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: this.config.sampleRate,
        },
      });

      // Create audio context
      this.audioContext = new AudioContext({
        sampleRate: this.config.sampleRate,
      });

      // Create analyser node
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = this.config.fftSize;
      this.analyser.smoothingTimeConstant = 0.8;

      // Connect microphone to analyser
      this.microphone = this.audioContext.createMediaStreamSource(this.stream);
      this.microphone.connect(this.analyser);

      // Allocate buffer for audio data
      this.dataArray = new Float32Array(this.analyser.frequencyBinCount);

      // Start processing loop
      this.processAudio();

      logger.debug("[VAD] Voice activity detection started", {
        threshold: this.config.energyThreshold,
        minSilence: this.config.minSilenceDuration,
        sampleRate: this.config.sampleRate,
      });
    } catch (error) {
      logger.error("[VAD] Failed to start VAD", { error });
      this.callbacks.onError?.(
        error instanceof Error ? error : new Error("Failed to start VAD")
      );
      throw error;
    }
  }

  /**
   * Stop Voice Activity Detection
   * Releases microphone and cleans up resources
   */
  stop(): void {
    logger.debug("[VAD] Stopping voice activity detection");

    // Cancel animation frame
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Disconnect audio nodes
    if (this.microphone) {
      this.microphone.disconnect();
      this.microphone = null;
    }

    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }

    // Close audio context
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    // Release microphone stream
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    this.dataArray = null;
    this.isSpeaking = false;
    this.silenceStart = null;
    this.speechStart = null;

    logger.debug("[VAD] Voice activity detection stopped");
  }

  /**
   * Main processing loop - analyzes audio in real-time
   */
  private processAudio = (): void => {
    if (!this.analyser || !this.dataArray) {
      return;
    }

    // Get current audio data
    this.analyser.getFloatTimeDomainData(this.dataArray);

    // Calculate RMS energy
    const rms = this.calculateRMS(this.dataArray);

    // Notify volume change
    this.callbacks.onVolumeChange?.(rms);

    const now = Date.now();

    // Check if energy exceeds threshold (speech detected)
    if (rms > this.config.energyThreshold) {
      // Speech detected
      if (!this.isSpeaking) {
        // Track when speech started
        if (this.speechStart === null) {
          this.speechStart = now;
        }

        // Check if speech has lasted long enough to trigger
        if (now - this.speechStart >= this.config.minSpeechDuration) {
          this.isSpeaking = true;
          this.silenceStart = null;
          logger.debug("[VAD] Speech started", { rms, threshold: this.config.energyThreshold });
          this.callbacks.onSpeechStart?.();
        }
      } else {
        // Already speaking, reset silence timer
        this.silenceStart = null;
      }
    } else {
      // Silence detected
      if (this.isSpeaking) {
        // Track when silence started
        if (this.silenceStart === null) {
          this.silenceStart = now;
        }

        // Check if silence has lasted long enough to end speech
        if (now - this.silenceStart! >= this.config.minSilenceDuration) {
          this.isSpeaking = false;
          this.speechStart = null;
          logger.debug("[VAD] Speech ended", {
            silenceDuration: now - this.silenceStart!,
            minRequired: this.config.minSilenceDuration
          });
          this.callbacks.onSpeechEnd?.();
        }
      } else {
        // Not speaking, reset speech start timer
        this.speechStart = null;
      }
    }

    // Schedule next frame
    this.animationFrameId = requestAnimationFrame(this.processAudio);
  };

  /**
   * Calculate RMS (Root Mean Square) energy from audio samples
   * RMS = sqrt(sum(sample^2) / count)
   */
  private calculateRMS(samples: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      sum += samples[i] * samples[i];
    }
    return Math.sqrt(sum / samples.length);
  }

  /**
   * Check if currently detecting speech
   */
  public isDetectingSpeech(): boolean {
    return this.isSpeaking;
  }

  /**
   * Update VAD configuration dynamically
   */
  public updateConfig(config: Partial<VADConfig>): void {
    if (config.energyThreshold !== undefined) {
      this.config.energyThreshold = config.energyThreshold;
    }
    if (config.minSilenceDuration !== undefined) {
      this.config.minSilenceDuration = config.minSilenceDuration;
    }
    if (config.minSpeechDuration !== undefined) {
      this.config.minSpeechDuration = config.minSpeechDuration;
    }
    logger.debug("[VAD] Configuration updated", this.config);
  }

  /**
   * Get current configuration
   */
  public getConfig(): Required<VADConfig> {
    return { ...this.config };
  }

  /**
   * Get audio stream (for passing to other services)
   */
  public getStream(): MediaStream | null {
    return this.stream;
  }

  /**
   * Calibrate VAD threshold based on ambient noise
   * Call this before starting conversation to measure background noise
   */
  async calibrate(durationMs: number = 2000): Promise<number> {
    if (!this.analyser || !this.dataArray) {
      throw new Error("VAD not started. Call start() first.");
    }

    logger.debug("[VAD] Calibrating... measuring ambient noise");

    const samples: number[] = [];
    const sampleInterval = 100; // Sample every 100ms
    const sampleCount = Math.floor(durationMs / sampleInterval);

    for (let i = 0; i < sampleCount; i++) {
      await new Promise((resolve) => setTimeout(resolve, sampleInterval));

      this.analyser!.getFloatTimeDomainData(this.dataArray!);
      const rms = this.calculateRMS(this.dataArray!);
      samples.push(rms);
    }

    // Calculate average noise level
    const avgNoise = samples.reduce((sum, val) => sum + val, 0) / samples.length;

    // Set threshold to 2x average noise (adaptive)
    const calibratedThreshold = avgNoise * 2;

    logger.debug("[VAD] Calibration complete", {
      avgNoise,
      calibratedThreshold,
      samples: samples.length,
    });

    this.config.energyThreshold = Math.max(calibratedThreshold, 0.01); // Minimum 0.01

    return this.config.energyThreshold;
  }
}

/**
 * Singleton instance for global VAD access
 */
let vadInstance: VoiceActivityDetector | null = null;

/**
 * Get or create VAD singleton instance
 */
export function getVAD(config?: VADConfig, callbacks?: VADCallbacks): VoiceActivityDetector {
  if (!vadInstance || config || callbacks) {
    vadInstance = new VoiceActivityDetector(config, callbacks);
  }
  return vadInstance;
}

/**
 * Destroy VAD singleton instance
 */
export function destroyVAD(): void {
  if (vadInstance) {
    vadInstance.stop();
    vadInstance = null;
  }
}
