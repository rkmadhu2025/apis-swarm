/**
 * Vapi-style Voice Agent Demo Component
 * Demonstrates real-time voice conversation with automatic speech detection
 */

import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, VolumeX, Sparkles, Settings, Loader2 } from "lucide-react";
import { VoiceActivityDetector, type VADConfig } from "@/lib/vadService";
import { VoiceWaveform } from "./VoiceWaveform";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { logger } from "@/lib/logger";

type AgentState = "idle" | "listening" | "thinking" | "speaking";

export function VAPIVoiceDemo() {
  const [isActive, setIsActive] = useState(false);
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [volume, setVolume] = useState(0);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // VAD configuration
  const [vadConfig, setVadConfig] = useState<VADConfig>({
    energyThreshold: 0.015,
    minSilenceDuration: 500,
    minSpeechDuration: 300,
  });

  const vadRef = useRef<VoiceActivityDetector | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (vadRef.current) {
        vadRef.current.stop();
      }
    };
  }, []);

  const handleStartVAD = async () => {
    try {
      logger.debug("[VAD Demo] Starting VAD...");

      // Create new VAD instance
      vadRef.current = new VoiceActivityDetector(vadConfig, {
        onSpeechStart: () => {
          logger.debug("[VAD Demo] 🎤 Speech detected!");
          setAgentState("listening");
          audioChunksRef.current = [];
          toast.info("Listening...", { duration: 1000 });
        },

        onSpeechEnd: () => {
          logger.debug("[VAD Demo] 🔇 Speech ended");
          setAgentState("thinking");
          toast.info("Processing...", { duration: 1000 });

          // Simulate AI processing
          setTimeout(() => {
            setAgentState("speaking");
            toast.success("AI responding...", { duration: 2000 });

            // Simulate AI speaking for 3 seconds
            setTimeout(() => {
              setAgentState("idle");
            }, 3000);
          }, 1000);
        },

        onVolumeChange: (vol) => {
          setVolume(vol);
        },

        onError: (error) => {
          logger.error("[VAD Demo] Error:", error);
          toast.error(`VAD Error: ${error.message}`);
          setIsActive(false);
        },
      });

      // Start VAD
      await vadRef.current.start();
      setIsActive(true);
      setAgentState("idle");
      toast.success("Voice agent started!", {
        description: "Start speaking naturally - no button needed"
      });

      logger.debug("[VAD Demo] VAD started successfully");
    } catch (error) {
      logger.error("[VAD Demo] Failed to start:", error);
      toast.error("Failed to start voice agent", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  const handleStopVAD = () => {
    logger.debug("[VAD Demo] Stopping VAD...");

    if (vadRef.current) {
      vadRef.current.stop();
      vadRef.current = null;
    }

    setIsActive(false);
    setAgentState("idle");
    setVolume(0);
    toast.info("Voice agent stopped");
  };

  const handleCalibrate = async () => {
    if (!vadRef.current) {
      toast.error("Start VAD first before calibrating");
      return;
    }

    setIsCalibrating(true);
    toast.info("Calibrating...", {
      description: "Stay silent for 2 seconds",
      duration: 2000,
    });

    try {
      const threshold = await vadRef.current.calibrate(2000);
      setVadConfig((prev) => ({ ...prev, energyThreshold: threshold }));
      toast.success(`Calibrated! Threshold: ${threshold.toFixed(4)}`);
    } catch (error) {
      toast.error("Calibration failed");
    } finally {
      setIsCalibrating(false);
    }
  };

  const getStateColor = (state: AgentState): string => {
    switch (state) {
      case "listening":
        return "primary";
      case "thinking":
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
        return "Waiting for speech...";
      case "listening":
        return "👂 Listening";
      case "thinking":
        return "🤔 Thinking";
      case "speaking":
        return "🗣️ Speaking";
    }
  };

  return (
    <div className="terminal-card p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Vapi-style Voice Agent</h3>
          <span className="text-xs px-2 py-1 bg-accent/20 text-accent rounded font-mono">
            BETA
          </span>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 hover:bg-muted rounded transition-colors"
        >
          <Settings className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="mb-6 p-4 bg-muted/30 rounded-lg space-y-3">
          <h4 className="text-sm font-medium mb-2">VAD Configuration</h4>

          {/* Energy Threshold */}
          <div>
            <label className="text-xs text-muted-foreground flex items-center justify-between mb-1">
              <span>Energy Threshold</span>
              <span className="font-mono">{vadConfig.energyThreshold?.toFixed(4)}</span>
            </label>
            <input
              type="range"
              min="0.001"
              max="0.1"
              step="0.001"
              value={vadConfig.energyThreshold}
              onChange={(e) => {
                const newThreshold = parseFloat(e.target.value);
                setVadConfig((prev) => ({ ...prev, energyThreshold: newThreshold }));
                if (vadRef.current) {
                  vadRef.current.updateConfig({ energyThreshold: newThreshold });
                }
              }}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Lower = more sensitive, Higher = less sensitive
            </p>
          </div>

          {/* Min Silence Duration */}
          <div>
            <label className="text-xs text-muted-foreground flex items-center justify-between mb-1">
              <span>Silence Duration (ms)</span>
              <span className="font-mono">{vadConfig.minSilenceDuration}ms</span>
            </label>
            <input
              type="range"
              min="200"
              max="2000"
              step="100"
              value={vadConfig.minSilenceDuration}
              onChange={(e) => {
                const newDuration = parseInt(e.target.value);
                setVadConfig((prev) => ({ ...prev, minSilenceDuration: newDuration }));
                if (vadRef.current) {
                  vadRef.current.updateConfig({ minSilenceDuration: newDuration }));
                }
              }}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-xs text-muted-foreground mt-1">
              How long to wait before considering speech ended
            </p>
          </div>

          {/* Calibrate Button */}
          <button
            onClick={handleCalibrate}
            disabled={!isActive || isCalibrating}
            className="w-full px-3 py-2 bg-primary/20 text-primary rounded hover:bg-primary/30 transition-colors disabled:opacity-50 text-sm"
          >
            {isCalibrating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                Calibrating...
              </>
            ) : (
              "Auto-Calibrate (2s)"
            )}
          </button>
        </div>
      )}

      {/* Main Control */}
      <div className="flex flex-col items-center gap-6">
        {/* State Indicator */}
        <div className="flex flex-col items-center gap-2">
          <div className={cn(
            "w-32 h-32 rounded-full flex items-center justify-center relative transition-all duration-300",
            agentState === "idle" && "bg-muted/30",
            agentState === "listening" && "bg-primary/20 ring-4 ring-primary/30 animate-pulse",
            agentState === "thinking" && "bg-terminal-amber/20 ring-4 ring-terminal-amber/30",
            agentState === "speaking" && "bg-accent/20 ring-4 ring-accent/30 animate-pulse"
          )}>
            {isActive ? (
              <Mic className={cn(
                "w-12 h-12 transition-colors",
                `text-${getStateColor(agentState)}`
              )} />
            ) : (
              <MicOff className="w-12 h-12 text-muted-foreground" />
            )}
          </div>

          {/* State Label */}
          <span className={cn(
            "text-sm font-medium transition-colors",
            `text-${getStateColor(agentState)}`
          )}>
            {isActive ? getStateLabel(agentState) : "Inactive"}
          </span>
        </div>

        {/* Volume Visualization */}
        {isActive && (
          <div className="w-full">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Audio Level</span>
              <span className="text-xs font-mono text-muted-foreground">
                {(volume * 100).toFixed(1)}%
              </span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all duration-100",
                  volume > vadConfig.energyThreshold!
                    ? "bg-primary"
                    : "bg-muted-foreground/50"
                )}
                style={{ width: `${Math.min(volume * 100, 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-[10px] text-muted-foreground">Silence</span>
              <div
                className="absolute w-1 h-3 bg-terminal-red opacity-50"
                style={{
                  left: `${(vadConfig.energyThreshold! / 0.1) * 100}%`,
                  marginLeft: "-2px",
                }}
              />
              <span className="text-[10px] text-terminal-red">
                Threshold: {(vadConfig.energyThreshold! * 100).toFixed(1)}%
              </span>
              <span className="text-[10px] text-muted-foreground">Speech</span>
            </div>
          </div>
        )}

        {/* Waveform (when speaking) */}
        {isActive && (agentState === "listening" || agentState === "speaking") && (
          <VoiceWaveform
            isActive={true}
            variant="bars"
            size="md"
            color={agentState === "listening" ? "primary" : "accent"}
          />
        )}

        {/* Start/Stop Button */}
        <button
          onClick={isActive ? handleStopVAD : handleStartVAD}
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
              Stop Voice Agent
            </>
          ) : (
            <>
              <Mic className="w-5 h-5" />
              Start Voice Agent
            </>
          )}
        </button>

        {/* Instructions */}
        <div className="text-center text-sm text-muted-foreground max-w-md">
          {!isActive ? (
            <p>
              Click "Start Voice Agent" to enable automatic speech detection.
              No need to press buttons - just speak naturally!
            </p>
          ) : (
            <p>
              ✨ Voice agent is listening. Start speaking and I'll detect when you start and stop automatically.
              The AI will respond in real-time.
            </p>
          )}
        </div>
      </div>

      {/* Info Panel */}
      <div className="mt-6 p-4 bg-muted/30 rounded-lg">
        <h4 className="text-xs font-semibold mb-2 flex items-center gap-2">
          <Sparkles className="w-3 h-3 text-primary" />
          Vapi.ai-style Features
        </h4>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>✅ Automatic speech detection (no button clicks)</li>
          <li>✅ Real-time volume monitoring</li>
          <li>✅ Adaptive calibration</li>
          <li>⏳ Streaming STT (coming next)</li>
          <li>⏳ Streaming LLM responses (coming next)</li>
          <li>⏳ Streaming TTS playback (coming next)</li>
          <li>⏳ Interrupt handling (coming next)</li>
        </ul>
      </div>
    </div>
  );
}
