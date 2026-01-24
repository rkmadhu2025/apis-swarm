/**
 * Whisper STT Service
 * Connects to self-hosted Whisper API for speech-to-text transcription
 * Supports: faster-whisper-server, whisper.cpp server, OpenAI Whisper API compatible
 */

import { z } from "zod";
import { loadConfig } from "./selfHostedConfig";
import { logger } from "./logger";

// Response validation
const whisperResponseSchema = z.object({
  text: z.string(),
  segments: z.array(z.object({
    start: z.number().optional(),
    end: z.number().optional(),
    text: z.string(),
  })).optional(),
  language: z.string().optional(),
  duration: z.number().optional(),
});

export interface WhisperTranscription {
  text: string;
  language?: string;
  duration?: number;
  segments?: { start?: number; end?: number; text: string }[];
}

export interface WhisperConfig {
  endpoint: string;
  model?: string;
  language?: string;
  apiKey?: string;
}

export interface AudioRecorderState {
  isRecording: boolean;
  audioBlob: Blob | null;
  error: string | null;
}

/**
 * AudioRecorder class for browser audio capture
 */
export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private stream: MediaStream | null = null;

  async start(): Promise<void> {
    try {
      this.audioChunks = [];
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000,
        } 
      });
      
      // Use webm for broader support, fallback to wav
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      
      this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
      
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };
      
      this.mediaRecorder.start(100); // Collect data every 100ms
      logger.debug("[AudioRecorder] Recording started");
    } catch (error) {
      console.error("[AudioRecorder] Failed to start:", error);
      throw new Error("Microphone access denied or unavailable");
    }
  }

  async stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error("No active recording"));
        return;
      }

      this.mediaRecorder.onstop = () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        this.cleanup();
        logger.debug("[AudioRecorder] Recording stopped, size:", audioBlob.size);
        resolve(audioBlob);
      };

      this.mediaRecorder.onerror = (event) => {
        this.cleanup();
        reject(new Error("Recording error"));
      };

      this.mediaRecorder.stop();
    });
  }

  private cleanup(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.audioChunks = [];
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === "recording";
  }
}

/**
 * Transcribe audio using Whisper API
 */
export async function transcribeAudio(
  audioBlob: Blob,
  config?: Partial<WhisperConfig>
): Promise<WhisperTranscription> {
  const appConfig = loadConfig();
  const whisperUrl = config?.endpoint || appConfig.speech.sttUrl || "http://localhost:9000";
  const model = config?.model || "base";
  const language = config?.language || "en";

  logger.debug(`[Whisper] Transcribing audio (${audioBlob.size} bytes) via ${whisperUrl}`);

  // Determine the proper file extension based on MIME type
  const mimeType = audioBlob.type || "audio/webm";
  const extension = mimeType.includes("wav") ? "wav"
    : mimeType.includes("mp3") ? "mp3"
    : mimeType.includes("ogg") ? "ogg"
    : mimeType.includes("m4a") ? "m4a"
    : "webm";

  // Build query parameters for whisper-asr-webservice
  const queryParams = new URLSearchParams({
    language: language,
    output: 'json',
    task: 'transcribe',
    encode: 'true',
  });

  // FormData with correct field name for whisper-asr-webservice
  const formData = new FormData();
  formData.append("audio_file", audioBlob, `audio.${extension}`);

  // Also create OpenAI-compatible formData
  const openaiFormData = new FormData();
  openaiFormData.append("file", audioBlob, `audio.${extension}`);
  openaiFormData.append("model", model);
  if (language) {
    openaiFormData.append("language", language);
  }
  openaiFormData.append("response_format", "json");

  let lastError: Error | null = null;

  // Try whisper-asr-webservice endpoint first (with query params)
  const primaryEndpoint = `${whisperUrl}/asr?${queryParams}`;

  try {
    const result = await tryTranscribe(primaryEndpoint, formData, config?.apiKey);
    return result;
  } catch (error) {
    console.warn(`[Whisper] Primary endpoint failed:`, error);
    lastError = error instanceof Error ? error : new Error(String(error));
  }

  // Try OpenAI compatible endpoint as fallback
  const openaiEndpoint = `${whisperUrl}/v1/audio/transcriptions`;
  try {
    const result = await tryTranscribe(openaiEndpoint, openaiFormData, config?.apiKey);
    logger.debug(`[Whisper] Success with OpenAI endpoint: ${openaiEndpoint}`);
    return result;
  } catch (error) {
    lastError = error instanceof Error ? error : new Error(String(error));
  }

  throw lastError || new Error("All Whisper endpoints failed");
}

async function tryTranscribe(
  endpoint: string, 
  formData: FormData,
  apiKey?: string
): Promise<WhisperTranscription> {
  const headers: HeadersInit = {};
  
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: formData,
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Whisper API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  
  // Handle different response formats
  if (typeof data === "string") {
    return { text: data };
  }

  if (data.text) {
    return {
      text: data.text,
      language: data.language,
      duration: data.duration,
      segments: data.segments,
    };
  }

  if (data.results && Array.isArray(data.results)) {
    return {
      text: data.results.map((r: any) => r.text || r.transcript).join(" "),
    };
  }

  if (data.transcript) {
    return { text: data.transcript };
  }

  throw new Error("Unknown Whisper response format");
}

/**
 * Test Whisper API connection
 */
export async function testWhisperConnection(): Promise<{
  connected: boolean;
  error?: string;
  latency?: number;
}> {
  const config = loadConfig();
  const whisperUrl = config.speech.sttUrl || "http://localhost:9000";

  const startTime = Date.now();

  try {
    // Try openapi.json endpoint (Whisper doesn't have /health)
    const healthResponse = await fetch(`${whisperUrl}/openapi.json`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });

    if (healthResponse.ok) {
      return {
        connected: true,
        latency: Date.now() - startTime,
      };
    }

    // Try root endpoint (returns 307 redirect to /docs)
    const rootResponse = await fetch(whisperUrl, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });

    return {
      connected: rootResponse.ok || rootResponse.status === 307 || rootResponse.status < 500,
      latency: Date.now() - startTime,
    };
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

/**
 * Mock transcription for demo when Whisper is not available
 */
export function getMockTranscription(): WhisperTranscription {
  const phrases = [
    "Check the status of our Kubernetes cluster",
    "Show me the CPU usage on production servers",
    "What alerts are currently firing?",
    "Deploy the latest version to staging",
    "Get pod logs for the API gateway",
    "Scale the web deployment to 5 replicas",
    "Show disk usage alerts",
    "Restart the cache service",
  ];

  return {
    text: phrases[Math.floor(Math.random() * phrases.length)],
    language: "en",
    duration: 2.5,
  };
}
