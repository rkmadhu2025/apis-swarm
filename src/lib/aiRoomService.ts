// AI Room Participant Service - Listen & Respond in LiveKit Rooms
import { loadConfig } from "./selfHostedConfig";
import { transcribeAudio } from "./whisperService";
import { chatWithOllama } from "./ollamaService";
import { searchKnowledgeBase, getRAGContext } from "./knowledgeBase";
import { synthesizeSpeech, speakText } from "./piperService";

export interface TranscriptionSegment {
  participantId: string;
  participantName: string;
  text: string;
  timestamp: Date;
  confidence: number;
}

export interface AIResponse {
  text: string;
  audioBuffer?: ArrayBuffer;
  ragContext?: string[];
}

// Audio buffer for continuous transcription
class AudioBuffer {
  private chunks: Float32Array[] = [];
  private sampleRate: number = 16000;
  private maxDuration: number = 10; // seconds

  addChunk(chunk: Float32Array) {
    this.chunks.push(chunk);
    
    // Keep only last maxDuration seconds
    const samplesPerSecond = this.sampleRate;
    const maxSamples = samplesPerSecond * this.maxDuration;
    
    let totalSamples = this.chunks.reduce((sum, c) => sum + c.length, 0);
    while (totalSamples > maxSamples && this.chunks.length > 0) {
      const removed = this.chunks.shift();
      totalSamples -= removed?.length || 0;
    }
  }

  getAudioBlob(): Blob {
    const totalLength = this.chunks.reduce((sum, c) => sum + c.length, 0);
    const combined = new Float32Array(totalLength);
    
    let offset = 0;
    for (const chunk of this.chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    // Convert to 16-bit PCM WAV
    const wavBuffer = float32ToWav(combined, this.sampleRate);
    return new Blob([wavBuffer], { type: "audio/wav" });
  }

  clear() {
    this.chunks = [];
  }

  getDuration(): number {
    const totalSamples = this.chunks.reduce((sum, c) => sum + c.length, 0);
    return totalSamples / this.sampleRate;
  }
}

// Convert Float32Array to WAV format
function float32ToWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // WAV header
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);

  // Audio data
  const offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return buffer;
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

// AI Room Service Class
export class AIRoomService {
  private audioBuffers: Map<string, AudioBuffer> = new Map();
  private transcriptionHistory: TranscriptionSegment[] = [];
  private isProcessing: boolean = false;
  private onTranscription?: (segment: TranscriptionSegment) => void;
  private onAIResponse?: (response: AIResponse) => void;
  private onAISpeaking?: (isSpeaking: boolean) => void;
  private processingInterval?: number;
  private ttsEnabled: boolean = true;

  constructor(options?: {
    onTranscription?: (segment: TranscriptionSegment) => void;
    onAIResponse?: (response: AIResponse) => void;
    onAISpeaking?: (isSpeaking: boolean) => void;
    ttsEnabled?: boolean;
  }) {
    this.onTranscription = options?.onTranscription;
    this.onAIResponse = options?.onAIResponse;
    this.onAISpeaking = options?.onAISpeaking;
    this.ttsEnabled = options?.ttsEnabled ?? true;
  }

  // Start processing audio from participants
  startListening() {
    // Process audio every 5 seconds
    this.processingInterval = window.setInterval(() => {
      this.processAllBuffers();
    }, 5000);
  }

  stopListening() {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
    }
    this.audioBuffers.clear();
  }

  // Add audio data from a participant
  addAudioData(participantId: string, participantName: string, audioData: Float32Array) {
    if (!this.audioBuffers.has(participantId)) {
      this.audioBuffers.set(participantId, new AudioBuffer());
    }
    this.audioBuffers.get(participantId)?.addChunk(audioData);
  }

  // Process all audio buffers
  private async processAllBuffers() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      for (const [participantId, buffer] of this.audioBuffers) {
        if (buffer.getDuration() >= 2) {
          // At least 2 seconds of audio
          const audioBlob = buffer.getAudioBlob();
          buffer.clear();

          // Transcribe using Whisper
          const transcription = await this.transcribeAudio(audioBlob);
          
          if (transcription && transcription.trim()) {
            const segment: TranscriptionSegment = {
              participantId,
              participantName: participantId, // Could be enhanced with actual names
              text: transcription,
              timestamp: new Date(),
              confidence: 0.9,
            };

            this.transcriptionHistory.push(segment);
            this.onTranscription?.(segment);

            // Check if AI should respond
            await this.maybeRespond(segment);
          }
        }
      }
    } catch (error) {
      console.error("Error processing audio buffers:", error);
    } finally {
      this.isProcessing = false;
    }
  }

  // Transcribe audio using self-hosted Whisper
  private async transcribeAudio(audioBlob: Blob): Promise<string | null> {
    try {
      const config = loadConfig();
      const whisperUrl = config.speech.sttUrl;

      if (!whisperUrl) {
        console.warn("Whisper URL not configured");
        return null;
      }

      const formData = new FormData();
      formData.append("file", audioBlob, "audio.wav");

      const response = await fetch(`${whisperUrl}/asr?output=json`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Whisper transcription failed: ${response.status}`);
      }

      const result = await response.json();
      return result.text || null;
    } catch (error) {
      console.error("Transcription error:", error);
      return null;
    }
  }

  // Decide if AI should respond to the transcription
  private async maybeRespond(segment: TranscriptionSegment) {
    const text = segment.text.toLowerCase();

    // Trigger words/phrases for AI to respond
    const triggerPatterns = [
      /\bai\b/,
      /\bagent\b/,
      /\bassistant\b/,
      /what('s| is) (the |)status/,
      /can you/,
      /help (me |us |)with/,
      /\banalyze\b/,
      /\bcheck\b.*\b(logs?|metrics?|status)/,
      /\brecommend\b/,
      /\bsugg(est|estion)/,
    ];

    const shouldRespond = triggerPatterns.some((pattern) => pattern.test(text));

    if (shouldRespond) {
      await this.generateResponse(segment.text);
    }
  }

  // Generate AI response using Ollama and speak via Piper
  private async generateResponse(userMessage: string) {
    try {
      // Get RAG context
      const relevantDocs = searchKnowledgeBase(userMessage);
      const ragContext = getRAGContext(userMessage);

      // Build conversation context from recent transcriptions
      const recentContext = this.transcriptionHistory
        .slice(-5)
        .map((s) => `${s.participantName}: ${s.text}`)
        .join("\n");

      const fullContext = `Recent conversation:\n${recentContext}\n\nRelevant documentation:\n${ragContext}`;

      const response = await chatWithOllama(
        [
          { role: "user", content: `You are an AI DevOps assistant participating in an incident response voice call. Respond briefly and helpfully. Keep your response concise (1-3 sentences) since it will be spoken aloud.\n\n${userMessage}` },
        ],
        fullContext
      );

      if (response) {
        // Generate TTS audio
        let audioBuffer: ArrayBuffer | undefined;
        
        if (this.ttsEnabled) {
          this.onAISpeaking?.(true);
          
          const audioData = await synthesizeSpeech(response);
          if (audioData) {
            audioBuffer = audioData;
            // Speak the response aloud
            await speakText(response);
          }
          
          this.onAISpeaking?.(false);
        }

        const aiResponse: AIResponse = {
          text: response,
          audioBuffer,
          ragContext: relevantDocs.map((d) => d.content),
        };

        this.onAIResponse?.(aiResponse);
      }
    } catch (error) {
      console.error("Failed to generate AI response:", error);
      this.onAISpeaking?.(false);
    }
  }

  // Enable/disable TTS
  setTTSEnabled(enabled: boolean) {
    this.ttsEnabled = enabled;
  }

  isTTSEnabled(): boolean {
    return this.ttsEnabled;
  }

  // Get recent transcription history
  getTranscriptionHistory(): TranscriptionSegment[] {
    return [...this.transcriptionHistory];
  }

  // Clear history
  clearHistory() {
    this.transcriptionHistory = [];
  }
}

// Singleton instance
let aiRoomServiceInstance: AIRoomService | null = null;

export function getAIRoomService(options?: {
  onTranscription?: (segment: TranscriptionSegment) => void;
  onAIResponse?: (response: AIResponse) => void;
  onAISpeaking?: (isSpeaking: boolean) => void;
  ttsEnabled?: boolean;
}): AIRoomService {
  if (!aiRoomServiceInstance || options) {
    aiRoomServiceInstance = new AIRoomService(options);
  }
  return aiRoomServiceInstance;
}
