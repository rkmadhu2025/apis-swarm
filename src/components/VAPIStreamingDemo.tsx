/**
 * Vapi-style Streaming Voice Demo
 * Demonstrates VAD + Streaming STT integration
 * Real-time transcription with automatic speech detection
 */

import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Settings, Loader2, Sparkles, Volume2, MessageSquare } from "lucide-react";
import { VoiceActivityDetector } from "@/lib/vadService";
import { AudioChunker } from "@/lib/audioChunker";
import { StreamingSTTClient, type StreamingTranscription } from "@/lib/streamingSTT";
import { VoiceWaveform } from "./VoiceWaveform";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { logger } from "@/lib/logger";

type AgentState = "idle" | "listening" | "processing" | "speaking";

interface TranscriptEntry {
  text: string;
  isFinal: boolean;
  timestamp: number;
}

export function VAPIStreamingDemo() {
  const [isActive, setIsActive] = useState(false);
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [volume, setVolume] = useState(0);
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [transcriptHistory, setTranscriptHistory] = useState<TranscriptEntry[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);

  const vadRef = useRef<VoiceActivityDetector | null>(null);
  const chunkerRef = useRef<AudioChunker | null>(null);
  const sttRef = useRef<StreamingSTTClient | null>(null);
  const speechStartTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (vadRef.current) vadRef.current.stop();
      if (chunkerRef.current) chunkerRef.current.stop();
      if (sttRef.current) sttRef.current.end();
    };
  }, []);

  const handleStart = async () => {
    try {
      logger.debug("[VAPI Demo] Starting integrated voice agent");

      // 1. Initialize STT client
      sttRef.current = new StreamingSTTClient(
        {
          provider: 'whisper',
          interimResults: true,
          punctuate: true,
        },
        {
          onTranscription: (transcription: StreamingTranscription) => {
            logger.debug("[VAPI Demo] Transcription received", {
              text: transcription.text,
              isFinal: transcription.isFinal,
            });

            setCurrentTranscript(transcription.text);

            if (transcription.isFinal) {
              // Calculate latency (time from speech start to final transcription)
              const transcriptionLatency = Date.now() - speechStartTimeRef.current;
              setLatency(transcriptionLatency);

              // Add to history
              setTranscriptHistory(prev => [...prev, {
                text: transcription.text,
                isFinal: true,
                timestamp: Date.now(),
              }]);

              logger.debug("[VAPI Demo] Final transcription", {
                text: transcription.text,
                latency: transcriptionLatency,
              });
            }
          },
          onError: (error) => {
            logger.error("[VAPI Demo] STT error", { error });
            toast.error("Transcription error", {
              description: error.message,
            });
          },
          onOpen: () => {
            logger.debug("[VAPI Demo] STT connection opened");
          },
          onClose: () => {
            logger.debug("[VAPI Demo] STT connection closed");
          },
        }
      );

      // 2. Initialize Audio Chunker
      chunkerRef.current = new AudioChunker(
        {
          chunkDurationMs: 200, // 200ms chunks for low latency
          sampleRate: 16000,
        },
        {
          onChunk: async (chunk) => {
            logger.debug("[VAPI Demo] Audio chunk ready", {
              sequence: chunk.sequence,
              size: chunk.data.size,
            });

            // Send chunk to STT
            if (sttRef.current) {
              await sttRef.current.sendChunk(chunk);
            }
          },
          onError: (error) => {
            logger.error("[VAPI Demo] Chunker error", { error });
            toast.error("Audio chunking error");
          },
        }
      );

      // 3. Initialize VAD
      vadRef.current = new VoiceActivityDetector(
        {
          energyThreshold: 0.015,
          minSilenceDuration: 500,
          minSpeechDuration: 300,
        },
        {
          onSpeechStart: async () => {
            logger.debug("[VAPI Demo] 🎤 Speech detected - starting transcription");
            speechStartTimeRef.current = Date.now();
            setAgentState("listening");
            setCurrentTranscript("");
            toast.info("Listening...", { duration: 1000 });

            // Start STT session
            if (sttRef.current) {
              await sttRef.current.start();
            }

            // Start chunking audio
            if (chunkerRef.current) {
              await chunkerRef.current.start();
            }
          },

          onSpeechEnd: async () => {
            logger.debug("[VAPI Demo] 🔇 Speech ended - finalizing transcription");
            setAgentState("processing");

            // Stop chunking
            if (chunkerRef.current) {
              await chunkerRef.current.stop();
            }

            // End STT session
            if (sttRef.current) {
              await sttRef.current.end();
            }

            // Simulate AI processing
            setTimeout(() => {
              setAgentState("speaking");
              toast.success("AI responding...", { duration: 2000 });

              // Back to idle after "speaking"
              setTimeout(() => {
                setAgentState("idle");
              }, 2000);
            }, 500);
          },

          onVolumeChange: (vol) => {
            setVolume(vol);
          },

          onError: (error) => {
            logger.error("[VAPI Demo] VAD error", { error });
            toast.error(`VAD Error: ${error.message}`);
            setIsActive(false);
          },
        }
      );

      // 4. Start VAD
      await vadRef.current.start();
      setIsActive(true);
      setAgentState("idle");

      toast.success("Voice agent started!", {
        description: "Speak naturally - real-time transcription enabled"
      });

      logger.debug("[VAPI Demo] All systems started successfully");
    } catch (error) {
      logger.error("[VAPI Demo] Failed to start", { error });
      toast.error("Failed to start voice agent", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  const handleStop = async () => {
    logger.debug("[VAPI Demo] Stopping all services");

    if (vadRef.current) {
      vadRef.current.stop();
      vadRef.current = null;
    }

    if (chunkerRef.current) {
      await chunkerRef.current.stop();
      chunkerRef.current = null;
    }

    if (sttRef.current) {
      await sttRef.current.end();
      sttRef.current = null;
    }

    setIsActive(false);
    setAgentState("idle");
    setVolume(0);
    setCurrentTranscript("");
    toast.info("Voice agent stopped");
  };

  const getStateColor = (state: AgentState): string => {
    switch (state) {
      case "listening":
        return "primary";
      case "processing":
        return "terminal-amber";
      case "speaking":
        return "accent";
      default:
        return "muted-foreground";
    }
  };

  const getStateLabel = (state: AgentState): string => {
    switch (state) {
      case "idle":
        return "Ready - Start speaking";
      case "listening":
        return "👂 Listening & Transcribing";
      case "processing":
        return "🤔 Processing";
      case "speaking":
        return "🗣️ AI Responding";
    }
  };

  return (
    <div className="terminal-card p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Real-time Voice Transcription</h3>
          <span className="text-xs px-2 py-1 bg-primary/20 text-primary rounded font-mono">
            STREAMING STT
          </span>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 hover:bg-muted rounded transition-colors"
        >
          <Settings className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Settings (if visible) */}
      {showSettings && (
        <div className="mb-6 p-4 bg-muted/30 rounded-lg space-y-2">
          <h4 className="text-sm font-medium mb-2">Pipeline Configuration</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">VAD Threshold:</span>
              <span className="ml-2 font-mono text-primary">1.5%</span>
            </div>
            <div>
              <span className="text-muted-foreground">Chunk Size:</span>
              <span className="ml-2 font-mono text-primary">200ms</span>
            </div>
            <div>
              <span className="text-muted-foreground">STT Provider:</span>
              <span className="ml-2 font-mono text-primary">Whisper</span>
            </div>
            <div>
              <span className="text-muted-foreground">Sample Rate:</span>
              <span className="ml-2 font-mono text-primary">16kHz</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Control */}
      <div className="flex flex-col items-center gap-6">
        {/* State Indicator */}
        <div className="flex flex-col items-center gap-2">
          <div
            className={cn(
              "w-32 h-32 rounded-full flex items-center justify-center relative transition-all duration-300",
              agentState === "idle" && "bg-muted/30",
              agentState === "listening" && "bg-primary/20 ring-4 ring-primary/30 animate-pulse",
              agentState === "processing" && "bg-terminal-amber/20 ring-4 ring-terminal-amber/30",
              agentState === "speaking" && "bg-accent/20 ring-4 ring-accent/30 animate-pulse"
            )}
          >
            {isActive ? (
              <Mic className={cn("w-12 h-12 transition-colors", `text-${getStateColor(agentState)}`)} />
            ) : (
              <MicOff className="w-12 h-12 text-muted-foreground" />
            )}
          </div>

          {/* State Label */}
          <span className={cn("text-sm font-medium transition-colors", `text-${getStateColor(agentState)}`)}>
            {isActive ? getStateLabel(agentState) : "Inactive"}
          </span>

          {/* Latency Badge */}
          {latency !== null && (
            <span className="text-xs px-2 py-1 bg-primary/20 text-primary rounded font-mono">
              ⚡ {latency}ms latency
            </span>
          )}
        </div>

        {/* Volume Visualization */}
        {isActive && (
          <div className="w-full">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Volume2 className="w-3 h-3" />
                Audio Level
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                {(volume * 100).toFixed(1)}%
              </span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all duration-100",
                  volume > 0.015 ? "bg-primary" : "bg-muted-foreground/50"
                )}
                style={{ width: `${Math.min(volume * 100, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Waveform */}
        {isActive && agentState === "listening" && (
          <VoiceWaveform isActive={true} variant="bars" size="md" color="primary" />
        )}

        {/* Current Transcription */}
        {currentTranscript && (
          <div className="w-full p-4 bg-primary/10 border border-primary/20 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-primary" />
              <span className="text-xs text-primary font-medium">
                {agentState === "listening" ? "Transcribing..." : "Final Transcription"}
              </span>
            </div>
            <p className="text-sm text-foreground">{currentTranscript}</p>
          </div>
        )}

        {/* Transcript History */}
        {transcriptHistory.length > 0 && (
          <div className="w-full p-4 bg-muted/30 rounded-lg max-h-48 overflow-y-auto">
            <h4 className="text-xs font-medium mb-2 text-muted-foreground">Transcript History</h4>
            <div className="space-y-2">
              {transcriptHistory.slice(-5).reverse().map((entry, idx) => (
                <div key={entry.timestamp} className="p-2 bg-background/50 rounded text-xs">
                  <span className="text-muted-foreground">
                    {new Date(entry.timestamp).toLocaleTimeString()}:
                  </span>
                  <span className="ml-2 text-foreground">{entry.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Start/Stop Button */}
        <button
          onClick={isActive ? handleStop : handleStart}
          className={cn(
            "px-8 py-3 rounded-lg font-medium transition-all flex items-center gap-2",
            isActive
              ? "bg-terminal-red text-white hover:bg-terminal-red/90"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          {isActive ? (
            <>
              <MicOff className="w-5 h-5" />
              Stop Streaming
            </>
          ) : (
            <>
              <Mic className="w-5 h-5" />
              Start Streaming STT
            </>
          )}
        </button>

        {/* Instructions */}
        <div className="text-center text-sm text-muted-foreground max-w-md">
          {!isActive ? (
            <p>
              Click "Start Streaming STT" to enable real-time transcription.
              Speech is automatically detected and transcribed as you speak!
            </p>
          ) : (
            <p>
              ✨ Start speaking naturally. Your speech is being transcribed in real-time with chunked audio processing (200ms chunks).
            </p>
          )}
        </div>
      </div>

      {/* Feature List */}
      <div className="mt-6 p-4 bg-muted/30 rounded-lg">
        <h4 className="text-xs font-semibold mb-2 flex items-center gap-2">
          <Sparkles className="w-3 h-3 text-primary" />
          Phase 2 Features (Active)
        </h4>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>✅ Voice Activity Detection (automatic speech detection)</li>
          <li>✅ Audio Chunking (200ms chunks for low latency)</li>
          <li>✅ Streaming STT (real-time transcription)</li>
          <li>✅ Partial transcriptions (see results as you speak)</li>
          <li>✅ Latency tracking (measure response time)</li>
          <li>⏳ Streaming LLM (coming next)</li>
          <li>⏳ Streaming TTS (coming next)</li>
          <li>⏳ End-to-end <500ms latency (final goal)</li>
        </ul>
      </div>
    </div>
  );
}
