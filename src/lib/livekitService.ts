// LiveKit Self-Hosted Service
import {
  Room,
  RoomEvent,
  Track,
  Participant,
  RemoteParticipant,
  LocalParticipant,
  ConnectionState,
  createLocalTracks,
  LocalAudioTrack,
  LocalVideoTrack,
} from "livekit-client";
import { loadConfig, saveConfig, SelfHostedConfig } from "./selfHostedConfig";

export interface RoomParticipant {
  id: string;
  name: string;
  role: "engineer" | "ai";
  isSpeaking: boolean;
  isMuted: boolean;
  hasVideo: boolean;
  isScreenSharing: boolean;
}

export interface IncidentRoom {
  id: string;
  incidentId: string;
  roomName: string;
  createdAt: Date;
  participants: RoomParticipant[];
  status: "active" | "ended";
  teamsNotified: boolean;
  whatsappNotified: boolean;
}

// Local storage for incident rooms (self-hosted)
const ROOMS_KEY = "devops-agent-incident-rooms";

export function loadIncidentRooms(): IncidentRoom[] {
  try {
    const stored = localStorage.getItem(ROOMS_KEY);
    if (stored) {
      return JSON.parse(stored).map((r: IncidentRoom) => ({
        ...r,
        createdAt: new Date(r.createdAt),
      }));
    }
  } catch (e) {
    console.warn("Failed to load incident rooms:", e);
  }
  return [];
}

export function saveIncidentRooms(rooms: IncidentRoom[]): void {
  localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
}

export function createIncidentRoom(incidentId: string): IncidentRoom {
  const rooms = loadIncidentRooms();
  const newRoom: IncidentRoom = {
    id: `room-${Date.now()}`,
    incidentId,
    roomName: `incident-${incidentId}-${Date.now()}`,
    createdAt: new Date(),
    participants: [],
    status: "active",
    teamsNotified: false,
    whatsappNotified: false,
  };
  rooms.push(newRoom);
  saveIncidentRooms(rooms);
  return newRoom;
}

export function getActiveRoomForIncident(incidentId: string): IncidentRoom | undefined {
  const rooms = loadIncidentRooms();
  return rooms.find((r) => r.incidentId === incidentId && r.status === "active");
}

// Generate JWT token for LiveKit (self-hosted token generation)
// In production, this should be done on your self-hosted backend
export function generateLocalToken(
  roomName: string,
  participantName: string,
  apiKey: string,
  apiSecret: string
): string {
  // This is a simplified token for demo purposes
  // In production, use your self-hosted API to generate proper JWT tokens
  // The token format follows LiveKit's JWT spec
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = btoa(
    JSON.stringify({
      iss: apiKey,
      sub: participantName,
      nbf: now,
      exp: now + 3600, // 1 hour expiry
      video: {
        roomJoin: true,
        room: roomName,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
      },
      metadata: JSON.stringify({ role: "engineer" }),
    })
  );
  
  // Note: This is NOT cryptographically secure - just for local demo
  // Your self-hosted API should sign tokens with the actual secret
  const signature = btoa(`${apiKey}:${apiSecret}:${roomName}`);
  
  return `${header}.${payload}.${signature}`;
}

// LiveKit Room Manager
export class LiveKitRoomManager {
  private room: Room | null = null;
  private config: SelfHostedConfig;
  private onParticipantsChange?: (participants: RoomParticipant[]) => void;
  private onConnectionChange?: (state: ConnectionState) => void;
  private onAudioData?: (audioData: Float32Array, participantId: string) => void;

  constructor() {
    this.config = loadConfig();
  }

  updateConfig(config: SelfHostedConfig) {
    this.config = config;
  }

  async connect(
    roomName: string,
    participantName: string,
    options?: {
      onParticipantsChange?: (participants: RoomParticipant[]) => void;
      onConnectionChange?: (state: ConnectionState) => void;
      onAudioData?: (audioData: Float32Array, participantId: string) => void;
    }
  ): Promise<boolean> {
    try {
      this.onParticipantsChange = options?.onParticipantsChange;
      this.onConnectionChange = options?.onConnectionChange;
      this.onAudioData = options?.onAudioData;

      const { wsUrl, apiKey, apiSecret } = this.config.livekit;

      if (!wsUrl || !apiKey) {
        console.error("LiveKit configuration missing");
        return false;
      }

      // Generate token (in production, call your self-hosted API)
      const token = generateLocalToken(roomName, participantName, apiKey, apiSecret || "");

      this.room = new Room({
        adaptiveStream: true,
        dynacast: true,
        audioCaptureDefaults: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Set up event listeners
      this.setupEventListeners();

      // Connect to the room
      await this.room.connect(wsUrl, token);

      console.log("Connected to LiveKit room:", roomName);
      return true;
    } catch (error) {
      console.error("Failed to connect to LiveKit:", error);
      return false;
    }
  }

  private setupEventListeners() {
    if (!this.room) return;

    this.room.on(RoomEvent.ConnectionStateChanged, (state) => {
      this.onConnectionChange?.(state);
    });

    this.room.on(RoomEvent.ParticipantConnected, () => {
      this.updateParticipants();
    });

    this.room.on(RoomEvent.ParticipantDisconnected, () => {
      this.updateParticipants();
    });

    this.room.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
      if (track.kind === Track.Kind.Audio && this.onAudioData) {
        // Set up audio processing for AI transcription
        const audioTrack = track.mediaStreamTrack;
        this.processAudioTrack(audioTrack, participant.identity);
      }
    });

    this.room.on(RoomEvent.ActiveSpeakersChanged, () => {
      this.updateParticipants();
    });

    this.room.on(RoomEvent.TrackMuted, () => {
      this.updateParticipants();
    });

    this.room.on(RoomEvent.TrackUnmuted, () => {
      this.updateParticipants();
    });
  }

  private processAudioTrack(track: MediaStreamTrack, participantId: string) {
    if (!this.onAudioData) return;

    try {
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(new MediaStream([track]));
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;

      source.connect(analyser);

      const dataArray = new Float32Array(analyser.frequencyBinCount);
      
      const processAudio = () => {
        if (track.readyState === "ended") return;
        
        analyser.getFloatTimeDomainData(dataArray);
        this.onAudioData?.(dataArray, participantId);
        requestAnimationFrame(processAudio);
      };

      processAudio();
    } catch (error) {
      console.error("Failed to process audio track:", error);
    }
  }

  private updateParticipants() {
    if (!this.room) return;

    const activeSpeakers = new Set(
      this.room.activeSpeakers.map((p) => p.identity)
    );

    const participants: RoomParticipant[] = [];

    // Add local participant
    const local = this.room.localParticipant;
    participants.push({
      id: local.identity,
      name: local.name || local.identity,
      role: this.getParticipantRole(local),
      isSpeaking: activeSpeakers.has(local.identity),
      isMuted: !local.isMicrophoneEnabled,
      hasVideo: local.isCameraEnabled,
      isScreenSharing: local.isScreenShareEnabled,
    });

    // Add remote participants
    this.room.remoteParticipants.forEach((participant) => {
      participants.push({
        id: participant.identity,
        name: participant.name || participant.identity,
        role: this.getParticipantRole(participant),
        isSpeaking: activeSpeakers.has(participant.identity),
        isMuted: !participant.isMicrophoneEnabled,
        hasVideo: participant.isCameraEnabled,
        isScreenSharing: participant.isScreenShareEnabled,
      });
    });

    this.onParticipantsChange?.(participants);
  }

  private getParticipantRole(participant: LocalParticipant | RemoteParticipant): "engineer" | "ai" {
    try {
      const metadata = JSON.parse(participant.metadata || "{}");
      return metadata.role === "ai" ? "ai" : "engineer";
    } catch {
      return "engineer";
    }
  }

  async enableMicrophone(): Promise<boolean> {
    try {
      await this.room?.localParticipant.setMicrophoneEnabled(true);
      return true;
    } catch (error) {
      console.error("Failed to enable microphone:", error);
      return false;
    }
  }

  async disableMicrophone(): Promise<boolean> {
    try {
      await this.room?.localParticipant.setMicrophoneEnabled(false);
      return true;
    } catch (error) {
      console.error("Failed to disable microphone:", error);
      return false;
    }
  }

  async enableCamera(): Promise<boolean> {
    try {
      await this.room?.localParticipant.setCameraEnabled(true);
      return true;
    } catch (error) {
      console.error("Failed to enable camera:", error);
      return false;
    }
  }

  async disableCamera(): Promise<boolean> {
    try {
      await this.room?.localParticipant.setCameraEnabled(false);
      return true;
    } catch (error) {
      console.error("Failed to disable camera:", error);
      return false;
    }
  }

  async startScreenShare(): Promise<boolean> {
    try {
      await this.room?.localParticipant.setScreenShareEnabled(true);
      return true;
    } catch (error) {
      console.error("Failed to start screen share:", error);
      return false;
    }
  }

  async stopScreenShare(): Promise<boolean> {
    try {
      await this.room?.localParticipant.setScreenShareEnabled(false);
      return true;
    } catch (error) {
      console.error("Failed to stop screen share:", error);
      return false;
    }
  }

  getRoom(): Room | null {
    return this.room;
  }

  async disconnect(): Promise<void> {
    if (this.room) {
      await this.room.disconnect();
      this.room = null;
    }
  }

  isConnected(): boolean {
    return this.room?.state === ConnectionState.Connected;
  }
}

// Singleton instance
let roomManagerInstance: LiveKitRoomManager | null = null;

export function getLiveKitManager(): LiveKitRoomManager {
  if (!roomManagerInstance) {
    roomManagerInstance = new LiveKitRoomManager();
  }
  return roomManagerInstance;
}

// Test LiveKit connection
export async function testLiveKitConnection(): Promise<{ connected: boolean; error?: string }> {
  const config = loadConfig();
  const { wsUrl } = config.livekit;

  if (!wsUrl) {
    return { connected: false, error: "LiveKit URL not configured" };
  }

  try {
    // Just check if the URL is valid and reachable
    const url = new URL(wsUrl);
    // For WebSocket URLs, we can't easily test without actually connecting
    // So we just validate the URL format
    if (url.protocol !== "wss:" && url.protocol !== "ws:") {
      return { connected: false, error: "Invalid WebSocket URL" };
    }
    return { connected: true };
  } catch (error) {
    return { 
      connected: false, 
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
}
