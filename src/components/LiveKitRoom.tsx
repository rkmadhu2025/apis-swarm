import { useState, useEffect, useCallback } from "react";
import { 
  Video, 
  VideoOff,
  Users, 
  Mic, 
  MicOff, 
  Phone, 
  Bot, 
  Copy, 
  Monitor,
  MonitorOff,
  Settings,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Wifi,
  Clock,
  Globe,
  Volume2,
  VolumeX,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ConnectionState } from "livekit-client";
import {
  getLiveKitManager,
  type RoomParticipant,
  createIncidentRoom,
  getActiveRoomForIncident,
  testLiveKitConnection,
  validateLiveKitConfig
} from "@/lib/livekitService";
import { 
  getAIRoomService, 
  type TranscriptionSegment, 
  type AIResponse 
} from "@/lib/aiRoomService";
import { sendIncidentNotification } from "@/lib/notificationService";
import { loadConfig } from "@/lib/selfHostedConfig";
import { testTTSConnection, stopTTS, getCurrentProvider, type TTSProviderStatus } from "@/lib/ttsProviderService";
import { VoiceWaveform } from "@/components/VoiceWaveform";
import { TTSProviderSelector } from "@/components/TTSProviderSelector";

interface LiveKitRoomProps {
  incidentId?: string;
  incidentTitle?: string;
  autoCreate?: boolean;
}

export function LiveKitRoom({ 
  incidentId = "INC-002", 
  incidentTitle = "Database connection pool exhausted",
  autoCreate = false
}: LiveKitRoomProps) {
  const [isInRoom, setIsInRoom] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionState, setConnectionState] = useState<ConnectionState | null>(null);
  const [participants, setParticipants] = useState<RoomParticipant[]>([]);
  const [isMuted, setIsMuted] = useState(true);
  const [hasVideo, setHasVideo] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [liveKitStatus, setLiveKitStatus] = useState<{ connected: boolean; error?: string } | null>(null);
  const [transcriptions, setTranscriptions] = useState<TranscriptionSegment[]>([]);
  const [aiResponses, setAiResponses] = useState<AIResponse[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [connectionLatency, setConnectionLatency] = useState<number | null>(null);
  const [roomDuration, setRoomDuration] = useState(0);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<TTSProviderStatus | null>(null);
  const [audioVisualization, setAudioVisualization] = useState<Uint8Array | undefined>();
  
  const config = loadConfig();
  const roomUrl = `${window.location.origin}/room/${incidentId}`;

  // Test LiveKit and Piper connection on mount and measure latency
  useEffect(() => {
    const testConnections = async () => {
      // First validate configuration
      const configValidation = validateLiveKitConfig();
      if (!configValidation.valid) {
        setLiveKitStatus({
          connected: false,
          error: configValidation.errors.join(", ")
        });
        return;
      }

      // Show warnings if any
      if (configValidation.warnings.length > 0) {
        console.warn("LiveKit config warnings:", configValidation.warnings);
      }

      // Then test actual connection
      const start = Date.now();
      const status = await testLiveKitConnection();
      const latency = Date.now() - start;
      setLiveKitStatus(status);
      if (status.connected) {
        setConnectionLatency(latency);
      }
    };

    testConnections();

    // Test TTS provider
    testTTSConnection().then(setTtsStatus);
  }, []);

  // Room duration timer
  useEffect(() => {
    let interval: number;
    if (isInRoom) {
      interval = window.setInterval(() => {
        setRoomDuration(prev => prev + 1);
      }, 1000);
    } else {
      setRoomDuration(0);
    }
    return () => clearInterval(interval);
  }, [isInRoom]);

  // Format duration as MM:SS
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Extract hostname from LiveKit URL
  const getLiveKitHost = () => {
    try {
      const url = new URL(config.livekit.wsUrl);
      return url.hostname;
    } catch {
      return config.livekit.wsUrl || "Not configured";
    }
  };

  // Auto-create room if needed
  useEffect(() => {
    if (autoCreate && incidentId) {
      const existingRoom = getActiveRoomForIncident(incidentId);
      if (!existingRoom) {
        createIncidentRoom(incidentId);
      }
    }
  }, [autoCreate, incidentId]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(roomUrl);
    toast.success("Room link copied!");
  };

  const handleJoinRoom = useCallback(async () => {
    setIsConnecting(true);

    try {
      // Validate configuration first
      const configValidation = validateLiveKitConfig();
      if (!configValidation.valid) {
        toast.error("LiveKit configuration invalid", {
          description: configValidation.errors[0],
        });
        setIsConnecting(false);
        return;
      }

      const manager = getLiveKitManager();
      const participantName = `User-${Date.now().toString(36)}`;

      // Set up AI room service with TTS
      const aiService = getAIRoomService({
        onTranscription: (segment) => {
          setTranscriptions(prev => [...prev.slice(-10), segment]);
        },
        onAIResponse: (response) => {
          setAiResponses(prev => [...prev.slice(-5), response]);
          toast.info("AI Assistant responded", {
            description: response.text.substring(0, 100) + "...",
          });
        },
        onAISpeaking: (speaking) => {
          setAiSpeaking(speaking);
        },
        ttsEnabled: ttsEnabled && ttsStatus?.connected,
      });

      console.log(`Attempting to connect to room: incident-${incidentId}`);

      const connected = await manager.connect(
        `incident-${incidentId}`,
        participantName,
        {
          onParticipantsChange: setParticipants,
          onConnectionChange: (state) => {
            setConnectionState(state);
            console.log("LiveKit connection state changed:", state);
          },
          onAudioData: (audioData, participantId) => {
            aiService.addAudioData(participantId, participantId, audioData);
          },
        }
      );

      if (connected) {
        setIsInRoom(true);
        aiService.startListening();
        toast.success("Joined incident room", {
          description: `Connected as ${participantName}`,
        });
      } else {
        const errorMsg = "Failed to connect to LiveKit room. Please check your configuration.";
        toast.error("Connection failed", {
          description: errorMsg,
        });
        console.error(errorMsg);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("LiveKit connection error:", error);
      toast.error("Connection error", {
        description: errorMessage,
      });
    }

    setIsConnecting(false);
  }, [incidentId, ttsEnabled, ttsStatus?.connected]);

  const handleLeaveRoom = useCallback(async () => {
    const manager = getLiveKitManager();
    const aiService = getAIRoomService();
    
    aiService.stopListening();
    await manager.disconnect();
    
    setIsInRoom(false);
    setParticipants([]);
    setTranscriptions([]);
    setAiResponses([]);
    toast.info("Left incident room");
  }, []);

  const handleToggleMute = useCallback(async () => {
    const manager = getLiveKitManager();
    
    if (isMuted) {
      const success = await manager.enableMicrophone();
      if (success) setIsMuted(false);
    } else {
      const success = await manager.disableMicrophone();
      if (success) setIsMuted(true);
    }
  }, [isMuted]);

  const handleToggleVideo = useCallback(async () => {
    const manager = getLiveKitManager();
    
    if (hasVideo) {
      const success = await manager.disableCamera();
      if (success) setHasVideo(false);
    } else {
      const success = await manager.enableCamera();
      if (success) setHasVideo(true);
    }
  }, [hasVideo]);

  const handleToggleScreenShare = useCallback(async () => {
    const manager = getLiveKitManager();
    
    if (isScreenSharing) {
      const success = await manager.stopScreenShare();
      if (success) setIsScreenSharing(false);
    } else {
      const success = await manager.startScreenShare();
      if (success) setIsScreenSharing(true);
    }
  }, [isScreenSharing]);

  const handleNotifyTeams = useCallback(async () => {
    const result = await sendIncidentNotification({
      incidentId,
      title: incidentTitle,
      severity: "high",
      description: "Incident response room is active. Join to collaborate.",
      roomLink: roomUrl,
    }, { teams: true });

    if (result.teams?.success) {
      toast.success("Teams notification sent!");
    } else {
      toast.error(result.teams?.error || "Failed to send Teams notification");
    }
  }, [incidentId, incidentTitle, roomUrl]);

  // Not in room - show join interface
  if (!isInRoom) {
    return (
      <div className="terminal-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Video className="w-5 h-5 text-accent" />
          <h3 className="font-semibold">Voice Room</h3>
          <span className="text-xs font-mono px-2 py-1 bg-terminal-red/20 text-terminal-red rounded ml-auto animate-pulse">
            Active Incident
          </span>
        </div>

        {/* Connection Status */}
        <div className="flex items-center gap-2 mb-4">
          {liveKitStatus === null ? (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              Checking LiveKit...
            </span>
          ) : liveKitStatus.connected ? (
            <span className="text-xs text-primary flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              LiveKit Ready
            </span>
          ) : (
            <span className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {liveKitStatus.error || "LiveKit not configured"}
            </span>
          )}
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="ml-auto p-1.5 hover:bg-muted rounded transition-colors"
          >
            <Settings className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {showSettings && (
          <div className="bg-muted/30 rounded-lg p-3 mb-4 space-y-3">
            <div className="text-xs space-y-1">
              <p><span className="text-muted-foreground">LiveKit URL:</span> {config.livekit.wsUrl || "Not set"}</p>
              <p><span className="text-muted-foreground">API Key:</span> {config.livekit.apiKey ? "••••••••" : "Not set"}</p>
            </div>
            <div className="border-t border-border pt-3">
              <TTSProviderSelector 
                compact 
                onProviderChange={() => testTTSConnection().then(setTtsStatus)} 
              />
            </div>
          </div>
        )}

        <div className="bg-muted/30 rounded-lg p-4 mb-4">
          <p className="text-sm text-foreground mb-1">{incidentId}: {incidentTitle}</p>
          <p className="text-xs text-muted-foreground">Room created • {participants.length} participants</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleJoinRoom}
            disabled={isConnecting || !liveKitStatus?.connected}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isConnecting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <Phone className="w-4 h-4" />
                Join Room
              </>
            )}
          </button>
          <button
            onClick={handleCopyLink}
            className="p-3 bg-muted hover:bg-muted/80 rounded-lg transition-colors"
            title="Copy room link"
          >
            <Copy className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-2 mt-3">
          <button
            onClick={handleNotifyTeams}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-muted hover:bg-muted/80 rounded text-xs transition-colors"
          >
            Notify Teams
          </button>
        </div>
      </div>
    );
  }

  // In room - show active room interface
  return (
    <div className="terminal-card overflow-hidden">
      {/* Room Header with Connection Info */}
      <div className="p-3 border-b border-border bg-muted/30">
        {/* Top row: Room name and timer */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className={cn(
              "w-2 h-2 rounded-full",
              connectionState === ConnectionState.Connected 
                ? "bg-primary animate-pulse" 
                : "bg-terminal-red animate-pulse"
            )} />
            <span className="text-sm font-medium">{incidentId} Response Room</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(roomDuration)}
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              {participants.length} participant{participants.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
        
        {/* Bottom row: Server info and latency */}
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <div className="flex items-center gap-1">
            <Globe className="w-3 h-3" />
            <span className="font-mono">{getLiveKitHost()}</span>
          </div>
          <div className="flex items-center gap-3">
            {connectionLatency !== null && (
              <span className={cn(
                "flex items-center gap-1 font-mono",
                connectionLatency < 100 ? "text-primary" : 
                connectionLatency < 300 ? "text-terminal-amber" : "text-terminal-red"
              )}>
                <Wifi className="w-3 h-3" />
                {connectionLatency}ms
              </span>
            )}
            <span className={cn(
              "px-1.5 py-0.5 rounded text-[9px] font-medium",
              connectionState === ConnectionState.Connected 
                ? "bg-primary/20 text-primary" 
                : "bg-terminal-amber/20 text-terminal-amber"
            )}>
              {connectionState === ConnectionState.Connected ? "CONNECTED" : "CONNECTING"}
            </span>
          </div>
        </div>
      </div>

      {/* Participants Grid */}
      <div className="p-4 grid grid-cols-3 gap-3">
        {participants.length === 0 ? (
          // Show placeholder when connecting
          <div className="col-span-3 flex items-center justify-center py-8 text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            Connecting to room...
          </div>
        ) : (
          participants.map((participant) => (
            <div
              key={participant.id}
              className={cn(
                "flex flex-col items-center gap-2 p-3 rounded-lg transition-all",
                participant.isSpeaking && "bg-primary/10 ring-2 ring-primary/50"
              )}
            >
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center relative",
                participant.role === "ai" ? "bg-primary/20" : "bg-accent/20"
              )}>
                {participant.role === "ai" ? (
                  <Bot className="w-6 h-6 text-primary" />
                ) : (
                  <Users className="w-6 h-6 text-accent" />
                )}
                {participant.isMuted && (
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-destructive rounded-full flex items-center justify-center">
                    <MicOff className="w-3 h-3 text-white" />
                  </div>
                )}
              </div>
              <span className="text-xs text-center truncate w-full">{participant.name}</span>
              {participant.isSpeaking && (
                <span className="text-[10px] text-primary">Speaking...</span>
              )}
              {participant.isScreenSharing && (
                <span className="text-[10px] text-accent">Sharing screen</span>
              )}
            </div>
          ))
        )}
      </div>

      {/* AI Transcript / Responses */}
      <div className="px-4 pb-4 space-y-2">
        {aiResponses.length > 0 && (
          <div className={cn(
            "rounded-lg p-3 border transition-all",
            aiSpeaking 
              ? "bg-primary/20 border-primary/40 ring-2 ring-primary/30" 
              : "bg-primary/10 border-primary/20"
          )}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-primary flex items-center gap-2">
                <Bot className="w-3 h-3" />
                AI Assistant
                {ttsStatus?.provider === "elevenlabs" && (
                  <span className="px-1 py-0.5 bg-accent/20 text-accent rounded text-[8px] font-semibold flex items-center gap-1">
                    <Sparkles className="w-2 h-2" />
                    HD
                  </span>
                )}
              </p>
              <div className="flex items-center gap-2">
                {aiSpeaking && (
                  <VoiceWaveform 
                    audioData={audioVisualization}
                    isActive={true}
                    variant="bars"
                    size="sm"
                    color="primary"
                  />
                )}
                {ttsStatus?.connected && (
                  <button
                    onClick={() => {
                      if (ttsEnabled) {
                        stopTTS();
                      }
                      setTtsEnabled(!ttsEnabled);
                      const aiService = getAIRoomService();
                      aiService.setTTSEnabled(!ttsEnabled);
                      toast.info(ttsEnabled ? "AI voice muted" : "AI voice enabled");
                    }}
                    className={cn(
                      "p-1 rounded transition-colors",
                      ttsEnabled ? "text-primary hover:bg-primary/20" : "text-muted-foreground hover:bg-muted"
                    )}
                    title={ttsEnabled ? "Mute AI voice" : "Enable AI voice"}
                  >
                    {ttsEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm text-foreground">
              {aiResponses[aiResponses.length - 1]?.text}
            </p>
          </div>
        )}
        
        {transcriptions.length > 0 && (
          <div className="bg-muted/30 rounded-lg p-3 max-h-24 overflow-y-auto">
            <p className="text-xs text-muted-foreground mb-1">Recent transcriptions:</p>
            {transcriptions.slice(-3).map((t, i) => (
              <p key={i} className="text-xs text-foreground">
                <span className="text-accent">{t.participantName}:</span> {t.text}
              </p>
            ))}
          </div>
        )}
        
        {aiResponses.length === 0 && transcriptions.length === 0 && (
          <div className="bg-muted/30 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground flex items-center gap-2">
                AI Agent
                {ttsStatus?.provider === "elevenlabs" && (
                  <span className="px-1 py-0.5 bg-accent/20 text-accent rounded text-[8px] font-semibold flex items-center gap-1">
                    <Sparkles className="w-2 h-2" />
                    ElevenLabs
                  </span>
                )}
              </p>
              {ttsStatus?.connected ? (
                <span className="text-[10px] text-primary flex items-center gap-1">
                  <Volume2 className="w-3 h-3" />
                  {ttsStatus.quality === "high" ? "HD Voice Ready" : "TTS Ready"}
                </span>
              ) : (
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <VolumeX className="w-3 h-3" />
                  TTS Offline
                </span>
              )}
            </div>
            <p className="text-sm text-foreground typing-cursor">
              I'm listening to the conversation. Say "AI" or "Agent" to ask me a question...
            </p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border flex items-center justify-center gap-3">
        <button
          onClick={handleToggleMute}
          className={cn(
            "p-3 rounded-full transition-colors",
            isMuted 
              ? "bg-terminal-red/20 text-terminal-red" 
              : "bg-primary/20 text-primary"
          )}
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        
        <button
          onClick={handleToggleVideo}
          className={cn(
            "p-3 rounded-full transition-colors",
            !hasVideo 
              ? "bg-muted hover:bg-muted/80 text-foreground" 
              : "bg-primary/20 text-primary"
          )}
          title={hasVideo ? "Turn off camera" : "Turn on camera"}
        >
          {hasVideo ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </button>
        
        <button
          onClick={handleToggleScreenShare}
          className={cn(
            "p-3 rounded-full transition-colors",
            !isScreenSharing 
              ? "bg-muted hover:bg-muted/80 text-foreground" 
              : "bg-accent/20 text-accent"
          )}
          title={isScreenSharing ? "Stop sharing" : "Share screen"}
        >
          {isScreenSharing ? <Monitor className="w-5 h-5" /> : <MonitorOff className="w-5 h-5" />}
        </button>
        
        <button
          onClick={handleLeaveRoom}
          className="px-6 py-3 bg-terminal-red text-white rounded-full hover:bg-terminal-red/90 transition-colors flex items-center gap-2"
        >
          <Phone className="w-4 h-4" />
          Leave
        </button>
      </div>
    </div>
  );
}
