/**
 * Vapi-style Full Pipeline Demo
 * VAD + Streaming STT + Streaming LLM
 * Complete real-time voice conversation
 */

import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Settings, Sparkles, Volume2, MessageSquare, Brain, Zap } from "lucide-react";
import { VoiceActivityDetector } from "@/lib/vadService";
import { AudioChunker } from "@/lib/audioChunker";
import { StreamingSTTClient } from "@/lib/streamingSTT";
import { StreamingLLMClient } from "@/lib/streamingLLM";
import { VoiceWaveform } from "./VoiceWaveform";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { logger } from "@/lib/logger";

type AgentState = "idle" | "listening" | "thinking" | "speaking";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  isStreaming?: boolean;
}

interface LatencyMetrics {
  vadDetection?: number;      // Time to detect speech
  sttTranscription?: number;  // Time to transcribe
  llmFirstToken?: number;     // Time to first LLM token
  llmComplete?: number;       // Time for complete response
  total?: number;             // Total end-to-end latency
}

export function VAPIFullDemo() {
  const [isActive, setIsActive] = useState(false);
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [volume, setVolume] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [currentResponse, setCurrentResponse] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [metrics, setMetrics] = useState<LatencyMetrics>({});

  const vadRef = useRef<VoiceActivityDetector | null>(null);
  const chunkerRef = useRef<AudioChunker | null>(null);
  const sttRef = useRef<StreamingSTTClient | null>(null);
  const llmRef = useRef<StreamingLLMClient | null>(null);

  const speechStartTimeRef = useRef<number>(0);
  const transcriptionStartTimeRef = useRef<number>(0);
  const llmStartTimeRef = useRef<number>(0);
  const firstTokenTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      // Cleanup
      if (vadRef.current) vadRef.current.stop();
      if (chunkerRef.current) chunkerRef.current.stop();
      if (sttRef.current) sttRef.current.end();
      if (llmRef.current) llmRef.current.stop();
    };
  }, []);

  const handleStart = async () => {
    try {
      logger.debug("[VAPI Full] Starting complete voice pipeline");

      // Initialize LLM client
      llmRef.current = new StreamingLLMClient(
        {
          provider: 'ollama',
          model: 'llama2',
          temperature: 0.7,
          systemPrompt: 'You are a helpful DevOps AI assistant. Give concise, practical answers.',
        },
        {
          onStart: () => {
            logger.debug("[VAPI Full] LLM streaming started");
            llmStartTimeRef.current = Date.now();
          },
          onToken: (token) => {
            // Track first token latency
            if (token.index === 0) {
              firstTokenTimeRef.current = Date.now();
              const firstTokenLatency = firstTokenTimeRef.current - llmStartTimeRef.current;
              setMetrics(prev => ({
                ...prev,
                llmFirstToken: firstTokenLatency,
              }));
              logger.debug("[VAPI Full] First token received", { latency: firstTokenLatency });
            }

            setCurrentResponse(prev => prev + token.text);
          },
          onSentence: (sentence) => {
            logger.debug("[VAPI Full] Complete sentence ready", {
              length: sentence.length,
              text: sentence.substring(0, 30) + "...",
            });
            // In Phase 4, we'll send this to TTS here
          },
          onComplete: (fullResponse) => {
            const llmCompleteLatency = Date.now() - llmStartTimeRef.current;
            const totalLatency = Date.now() - speechStartTimeRef.current;

            setMetrics(prev => ({
              ...prev,
              llmComplete: llmCompleteLatency,
              total: totalLatency,
            }));

            logger.debug("[VAPI Full] LLM complete", {
              llmLatency: llmCompleteLatency,
              totalLatency,
            });

            // Add assistant message
            setMessages(prev => [...prev, {
              role: 'assistant',
              content: fullResponse,
              timestamp: Date.now(),
            }]);

            setCurrentResponse("");
            setAgentState("idle");

            toast.success("Response complete", {
              description: `Total: ${totalLatency}ms`,
            });
          },
          onError: (error) => {
            logger.error("[VAPI Full] LLM error", { error });
            toast.error("LLM error", { description: error.message });
            setAgentState("idle");
          },
        }
      );

      // Initialize STT client
      sttRef.current = new StreamingSTTClient(
        {
          provider: 'whisper',
          interimResults: true,
        },
        {
          onTranscription: (transcription) => {
            setCurrentTranscript(transcription.text);

            if (transcription.isFinal) {
              const sttLatency = Date.now() - transcriptionStartTimeRef.current;
              setMetrics(prev => ({
                ...prev,
                sttTranscription: sttLatency,
              }));

              logger.debug("[VAPI Full] Final transcription", {
                text: transcription.text,
                latency: sttLatency,
              });

              // Add user message
              setMessages(prev => [...prev, {
                role: 'user',
                content: transcription.text,
                timestamp: Date.now(),
              }]);

              setCurrentTranscript("");

              // Start LLM response
              setAgentState("thinking");
              toast.info("Generating response...");

              if (llmRef.current) {
                llmRef.current.stream(transcription.text).catch(error => {
                  logger.error("[VAPI Full] LLM stream failed", { error });
                  toast.error("Failed to generate response");
                  setAgentState("idle");
                });
              }
            }
          },
          onError: (error) => {
            logger.error("[VAPI Full] STT error", { error });
            toast.error("Transcription error");
          },
        }
      );

      // Initialize Audio Chunker
      chunkerRef.current = new AudioChunker(
        { chunkDurationMs: 200, sampleRate: 16000 },
        {
          onChunk: async (chunk) => {
            if (sttRef.current) {
              await sttRef.current.sendChunk(chunk);
            }
          },
          onError: (error) => {
            logger.error("[VAPI Full] Chunker error", { error });
          },
        }
      );

      // Initialize VAD
      vadRef.current = new VoiceActivityDetector(
        {
          energyThreshold: 0.015,
          minSilenceDuration: 500,
          minSpeechDuration: 300,
        },
        {
          onSpeechStart: async () => {
            speechStartTimeRef.current = Date.now();
            logger.debug("[VAPI Full] Speech detected");

            const vadLatency = Date.now() - speechStartTimeRef.current;
            setMetrics({
              vadDetection: vadLatency,
            });

            setAgentState("listening");
            toast.info("Listening...", { duration: 1000 });

            transcriptionStartTimeRef.current = Date.now();

            // Start STT and chunking
            if (sttRef.current) await sttRef.current.start();
            if (chunkerRef.current) await chunkerRef.current.start();
          },

          onSpeechEnd: async () => {
            logger.debug("[VAPI Full] Speech ended");

            // Stop chunking and finalize STT
            if (chunkerRef.current) await chunkerRef.current.stop();
            if (sttRef.current) await sttRef.current.end();
          },

          onVolumeChange: (vol) => {
            setVolume(vol);
          },

          onError: (error) => {
            logger.error("[VAPI Full] VAD error", { error });
            toast.error(`VAD error: ${error.message}`);
            setIsActive(false);
          },
        }
      );

      // Start VAD
      await vadRef.current.start();
      setIsActive(true);
      setAgentState("idle");

      toast.success("Voice assistant started!", {
        description: "Speak naturally for real-time conversation"
      });

      logger.debug("[VAPI Full] All systems started");
    } catch (error) {
      logger.error("[VAPI Full] Failed to start", { error });
      toast.error("Failed to start", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  const handleStop = async () => {
    logger.debug("[VAPI Full] Stopping all services");

    if (vadRef.current) vadRef.current.stop();
    if (chunkerRef.current) await chunkerRef.current.stop();
    if (sttRef.current) await sttRef.current.end();
    if (llmRef.current) llmRef.current.stop();

    vadRef.current = null;
    chunkerRef.current = null;
    sttRef.current = null;
    llmRef.current = null;

    setIsActive(false);
    setAgentState("idle");
    setVolume(0);
    toast.info("Voice assistant stopped");
  };

  const getStateColor = (state: AgentState): string => {
    switch (state) {
      case "listening": return "primary";
      case "thinking": return "terminal-amber";
      case "speaking": return "accent";
      default: return "muted-foreground";
    }
  };

  const getStateLabel = (state: AgentState): string => {
    switch (state) {
      case "idle": return "Ready";
      case "listening": return "👂 Listening";
      case "thinking": return "🤔 Thinking";
      case "speaking": return "🗣️ Speaking";
    }
  };

  return (
    <div className="terminal-card p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Vapi-style Voice Assistant</h3>
          <span className="text-xs px-2 py-1 bg-primary/20 text-primary rounded font-mono">
            FULL PIPELINE
          </span>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 hover:bg-muted rounded transition-colors"
        >
          <Settings className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Latency Metrics */}
      {(metrics.total || metrics.llmFirstToken || metrics.sttTranscription) && (
        <div className="mb-4 p-3 bg-primary/10 border border-primary/20 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-primary">Performance Metrics</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {metrics.vadDetection && (
              <div>
                <span className="text-muted-foreground">VAD:</span>
                <span className="ml-2 font-mono text-primary">{metrics.vadDetection}ms</span>
              </div>
            )}
            {metrics.sttTranscription && (
              <div>
                <span className="text-muted-foreground">STT:</span>
                <span className="ml-2 font-mono text-primary">{metrics.sttTranscription}ms</span>
              </div>
            )}
            {metrics.llmFirstToken && (
              <div>
                <span className="text-muted-foreground">First Token:</span>
                <span className="ml-2 font-mono text-accent">{metrics.llmFirstToken}ms</span>
              </div>
            )}
            {metrics.total && (
              <div className="col-span-2">
                <span className="text-muted-foreground">Total:</span>
                <span className="ml-2 font-mono text-primary font-bold">{metrics.total}ms</span>
                <span className="ml-2 text-muted-foreground">
                  (Target: <500ms)
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* State Indicator */}
      <div className="flex flex-col items-center gap-4 mb-6">
        <div className="flex flex-col items-center gap-2">
          <div
            className={cn(
              "w-24 h-24 rounded-full flex items-center justify-center relative transition-all duration-300",
              agentState === "idle" && "bg-muted/30",
              agentState === "listening" && "bg-primary/20 ring-4 ring-primary/30 animate-pulse",
              agentState === "thinking" && "bg-terminal-amber/20 ring-4 ring-terminal-amber/30",
              agentState === "speaking" && "bg-accent/20 ring-4 ring-accent/30 animate-pulse"
            )}
          >
            {isActive ? (
              <Mic className={cn("w-10 h-10", `text-${getStateColor(agentState)}`)} />
            ) : (
              <MicOff className="w-10 h-10 text-muted-foreground" />
            )}
          </div>
          <span className={cn("text-sm font-medium", `text-${getStateColor(agentState)}`)}>
            {isActive ? getStateLabel(agentState) : "Inactive"}
          </span>
        </div>

        {/* Volume meter */}
        {isActive && agentState === "listening" && (
          <div className="w-full max-w-xs">
            <div className="flex items-center gap-2 mb-1">
              <Volume2 className="w-3 h-3 text-muted-foreground" />
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all",
                    volume > 0.015 ? "bg-primary" : "bg-muted-foreground/50"
                  )}
                  style={{ width: `${Math.min(volume * 100, 100)}%` }}
                />
              </div>
              <span className="text-xs font-mono text-muted-foreground w-12">
                {(volume * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        )}

        {/* Waveform */}
        {isActive && (agentState === "listening" || agentState === "speaking") && (
          <VoiceWaveform
            isActive={true}
            variant="bars"
            size="sm"
            color={agentState === "listening" ? "primary" : "accent"}
          />
        )}
      </div>

      {/* Current Activity */}
      {currentTranscript && (
        <div className="mb-4 p-3 bg-primary/10 border border-primary/20 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <span className="text-xs text-primary font-medium">Transcribing...</span>
          </div>
          <p className="text-sm text-foreground">{currentTranscript}</p>
        </div>
      )}

      {currentResponse && (
        <div className="mb-4 p-3 bg-accent/10 border border-accent/20 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="w-4 h-4 text-accent" />
            <span className="text-xs text-accent font-medium">AI Responding...</span>
          </div>
          <p className="text-sm text-foreground">{currentResponse}</p>
        </div>
      )}

      {/* Conversation History */}
      {messages.length > 0 && (
        <div className="mb-4 p-4 bg-muted/30 rounded-lg max-h-64 overflow-y-auto">
          <h4 className="text-xs font-medium mb-3 text-muted-foreground">Conversation</h4>
          <div className="space-y-3">
            {messages.slice(-5).map((msg, idx) => (
              <div
                key={idx}
                className={cn(
                  "p-2 rounded text-sm",
                  msg.role === "user"
                    ? "bg-primary/10 border border-primary/20"
                    : "bg-accent/10 border border-accent/20"
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  {msg.role === "user" ? (
                    <MessageSquare className="w-3 h-3 text-primary" />
                  ) : (
                    <Brain className="w-3 h-3 text-accent" />
                  )}
                  <span className="text-xs font-medium capitalize">{msg.role}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-foreground">{msg.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Start/Stop Button */}
      <button
        onClick={isActive ? handleStop : handleStart}
        className={cn(
          "w-full px-6 py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2",
          isActive
            ? "bg-terminal-red text-white hover:bg-terminal-red/90"
            : "bg-primary text-primary-foreground hover:bg-primary/90"
        )}
      >
        {isActive ? (
          <>
            <MicOff className="w-5 h-5" />
            Stop Voice Assistant
          </>
        ) : (
          <>
            <Mic className="w-5 h-5" />
            Start Voice Assistant
          </>
        )}
      </button>

      {/* Instructions */}
      <div className="mt-4 text-center text-sm text-muted-foreground">
        {!isActive ? (
          <p>Start the voice assistant and have a real-time conversation with AI</p>
        ) : (
          <p>✨ Speak naturally - your voice is being processed in real-time!</p>
        )}
      </div>

      {/* Feature Status */}
      <div className="mt-6 p-4 bg-muted/30 rounded-lg">
        <h4 className="text-xs font-semibold mb-2 flex items-center gap-2">
          <Sparkles className="w-3 h-3 text-primary" />
          Phase 3 Complete
        </h4>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>✅ Voice Activity Detection (automatic)</li>
          <li>✅ Audio Chunking (200ms)</li>
          <li>✅ Streaming STT (real-time transcription)</li>
          <li>✅ Streaming LLM (token-by-token responses)</li>
          <li>✅ Latency tracking</li>
          <li>⏳ Streaming TTS (Phase 4 - next!)</li>
          <li>⏳ Sub-500ms latency (Phase 6 - final goal)</li>
        </ul>
      </div>
    </div>
  );
}
