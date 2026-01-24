// ElevenLabs TTS Service - High-quality cloud voice synthesis
// Note: Requires Supabase configuration (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY)

let supabaseClient: any = null;

// Lazy-load supabase to handle missing configuration gracefully
async function getSupabaseClient() {
  if (supabaseClient !== null) return supabaseClient;

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.warn("[ElevenLabs] Supabase not configured - ElevenLabs TTS will not be available");
    supabaseClient = false; // Mark as unavailable
    return false;
  }

  try {
    const { supabase } = await import("@/integrations/supabase/client");
    supabaseClient = supabase;
    return supabase;
  } catch (error) {
    console.error("[ElevenLabs] Failed to load Supabase client:", error);
    supabaseClient = false;
    return false;
  }
}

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
  charactersRemaining?: number;
}

// Default high-quality voice
const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"; // Rachel - warm, professional

// Test ElevenLabs connection via edge function
export async function testElevenLabsConnection(): Promise<ElevenLabsStatus> {
  try {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      return {
        connected: false,
        error: "Supabase not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY."
      };
    }

    const start = Date.now();

    const { data, error } = await supabase.functions.invoke("elevenlabs-tts", {
      body: { action: "test" }
    });

    const latency = Date.now() - start;

    if (error) {
      return { connected: false, error: error.message };
    }

    if (data?.error) {
      return { connected: false, error: data.error };
    }

    return {
      connected: true,
      voices: data?.voices || [],
      latency,
      charactersRemaining: data?.charactersRemaining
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
  try {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      console.warn("[ElevenLabs] Cannot fetch voices - Supabase not configured");
      return [];
    }

    const { data, error } = await supabase.functions.invoke("elevenlabs-tts", {
      body: { action: "voices" }
    });

    if (error || data?.error) {
      console.warn("Failed to fetch voices:", error || data?.error);
      return [];
    }

    return data?.voices || [];
  } catch (e) {
    console.warn("Failed to fetch voices:", e);
    return [];
  }
}

// Synthesize speech via edge function
export async function synthesizeElevenLabsSpeech(
  text: string,
  options: ElevenLabsOptions = {}
): Promise<ArrayBuffer | null> {
  try {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      console.error("[ElevenLabs] Cannot synthesize speech - Supabase not configured");
      return null;
    }

    const { data, error } = await supabase.functions.invoke("elevenlabs-tts", {
      body: {
        action: "synthesize",
        text,
        voice_id: options.voice_id || DEFAULT_VOICE_ID,
        model_id: options.model_id || "eleven_multilingual_v2",
        voice_settings: {
          stability: options.stability ?? 0.5,
          similarity_boost: options.similarity_boost ?? 0.75,
          style: options.style ?? 0.0,
          use_speaker_boost: options.use_speaker_boost ?? true
        }
      }
    });

    if (error) {
      console.error("ElevenLabs synthesis error:", error);
      return null;
    }

    if (data?.error) {
      console.error("ElevenLabs API error:", data.error);
      return null;
    }

    // Edge function returns base64 audio
    if (data?.audio) {
      const binaryString = atob(data.audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes.buffer;
    }

    return null;
  } catch (e) {
    console.error("ElevenLabs synthesis failed:", e);
    return null;
  }
}

// Audio player for ElevenLabs with visualization support
class ElevenLabsAudioPlayer {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private isPlaying = false;
  private onVisualizationData?: (data: Uint8Array) => void;
  private animationFrame: number | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      this.audioContext = new AudioContext();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.connect(this.audioContext.destination);
    }
  }

  setVisualizationCallback(callback: (data: Uint8Array) => void) {
    this.onVisualizationData = callback;
  }

  private updateVisualization() {
    if (!this.analyser || !this.onVisualizationData || !this.isPlaying) return;
    
    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(dataArray);
    this.onVisualizationData(dataArray);
    
    this.animationFrame = requestAnimationFrame(() => this.updateVisualization());
  }

  async play(audioBuffer: ArrayBuffer): Promise<void> {
    if (!this.audioContext || !this.analyser) return;
    
    // Resume context if suspended
    if (this.audioContext.state === "suspended") {
      await this.audioContext.resume();
    }
    
    // Stop current playback
    this.stop();
    
    try {
      const buffer = await this.audioContext.decodeAudioData(audioBuffer.slice(0));
      this.currentSource = this.audioContext.createBufferSource();
      this.currentSource.buffer = buffer;
      this.currentSource.connect(this.analyser);
      
      this.isPlaying = true;
      this.updateVisualization();
      
      this.currentSource.onended = () => {
        this.isPlaying = false;
        if (this.animationFrame) {
          cancelAnimationFrame(this.animationFrame);
        }
        // Send zero data to clear visualization
        if (this.onVisualizationData) {
          this.onVisualizationData(new Uint8Array(128).fill(0));
        }
      };
      
      this.currentSource.start();
    } catch (e) {
      console.error("Failed to play audio:", e);
      this.isPlaying = false;
    }
  }

  stop() {
    if (this.currentSource) {
      try {
        this.currentSource.stop();
      } catch (e) {
        // Already stopped
      }
      this.currentSource = null;
    }
    this.isPlaying = false;
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

// Singleton player
let elevenLabsPlayer: ElevenLabsAudioPlayer | null = null;

export function getElevenLabsPlayer(): ElevenLabsAudioPlayer {
  if (!elevenLabsPlayer) {
    elevenLabsPlayer = new ElevenLabsAudioPlayer();
  }
  return elevenLabsPlayer;
}

// Convenience function: synthesize and play with visualization
export async function speakWithElevenLabs(
  text: string,
  options: ElevenLabsOptions = {},
  onVisualization?: (data: Uint8Array) => void
): Promise<boolean> {
  const player = getElevenLabsPlayer();
  
  if (onVisualization) {
    player.setVisualizationCallback(onVisualization);
  }
  
  const audioBuffer = await synthesizeElevenLabsSpeech(text, options);
  
  if (audioBuffer) {
    await player.play(audioBuffer);
    return true;
  }
  
  return false;
}

export function stopElevenLabsSpeech() {
  const player = getElevenLabsPlayer();
  player.stop();
}
