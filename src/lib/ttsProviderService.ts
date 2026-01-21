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
} from "./elevenlabsService";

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

// Test connection for specified or current provider
export async function testTTSConnection(provider?: TTSProvider): Promise<TTSProviderStatus> {
  const activeProvider = provider || getCurrentProvider();
  
  if (activeProvider === "elevenlabs") {
    const status = await testElevenLabsConnection();
    return {
      provider: "elevenlabs",
      connected: status.connected,
      error: status.error,
      latency: status.latency,
      voices: status.voices,
      quality: "high"
    };
  }
  
  // Piper
  const status = await testPiperConnection();
  return {
    provider: "piper",
    connected: status.connected,
    error: status.error,
    latency: status.latency,
    quality: "standard"
  };
}

// Synthesize speech with automatic provider selection
export async function synthesizeTTS(
  text: string,
  options: UnifiedTTSOptions = {}
): Promise<ArrayBuffer | null> {
  const provider = options.provider || getCurrentProvider();
  
  if (provider === "elevenlabs") {
    const elevenLabsOptions: ElevenLabsOptions = {
      voice_id: options.voiceId,
      model_id: options.modelId,
      stability: options.stability,
      similarity_boost: options.similarityBoost,
      style: options.style
    };
    return synthesizeElevenLabsSpeech(text, elevenLabsOptions);
  }
  
  // Piper
  return synthesizeSpeech(text, {
    voice: options.voice,
    speed: options.speed,
    pitch: options.pitch
  });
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
  const audioBuffer = await synthesizeTTS(text, options);
  
  if (audioBuffer) {
    await playTTSAudio(audioBuffer, options.provider, onVisualization);
    return true;
  }
  
  return false;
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
