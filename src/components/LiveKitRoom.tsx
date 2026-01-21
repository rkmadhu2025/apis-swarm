import { useState } from "react";
import { Video, Users, Mic, MicOff, Phone, Bot, Copy, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Participant {
  id: string;
  name: string;
  role: "engineer" | "ai";
  isSpeaking: boolean;
}

const DEMO_PARTICIPANTS: Participant[] = [
  { id: "1", name: "DevOps Agent", role: "ai", isSpeaking: true },
  { id: "2", name: "John (SRE)", role: "engineer", isSpeaking: false },
  { id: "3", name: "Alice (Platform)", role: "engineer", isSpeaking: false },
];

export function LiveKitRoom() {
  const [isInRoom, setIsInRoom] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const roomUrl = "https://meet.linkedeye.io/incident-room-INC-002";

  const handleCopyLink = () => {
    navigator.clipboard.writeText(roomUrl);
    toast.success("Room link copied!");
  };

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

        <div className="bg-muted/30 rounded-lg p-4 mb-4">
          <p className="text-sm text-foreground mb-1">INC-002: Database connection pool exhausted</p>
          <p className="text-xs text-muted-foreground">Room created 12m ago • 3 participants</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setIsInRoom(true)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Phone className="w-4 h-4" />
            Join Room
          </button>
          <button
            onClick={handleCopyLink}
            className="p-3 bg-muted hover:bg-muted/80 rounded-lg transition-colors"
          >
            <Copy className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="terminal-card overflow-hidden">
      {/* Room Header */}
      <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-terminal-red animate-pulse" />
          <span className="text-sm font-medium">INC-002 Response Room</span>
        </div>
        <span className="text-xs font-mono text-muted-foreground">12:34</span>
      </div>

      {/* Participants */}
      <div className="p-4 grid grid-cols-3 gap-3">
        {DEMO_PARTICIPANTS.map((participant) => (
          <div
            key={participant.id}
            className={cn(
              "flex flex-col items-center gap-2 p-3 rounded-lg transition-all",
              participant.isSpeaking && "bg-primary/10 ring-2 ring-primary/50"
            )}
          >
            <div className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center",
              participant.role === "ai" ? "bg-primary/20" : "bg-accent/20"
            )}>
              {participant.role === "ai" ? (
                <Bot className="w-6 h-6 text-primary" />
              ) : (
                <Users className="w-6 h-6 text-accent" />
              )}
            </div>
            <span className="text-xs text-center truncate w-full">{participant.name}</span>
            {participant.isSpeaking && (
              <span className="text-[10px] text-primary">Speaking...</span>
            )}
          </div>
        ))}
      </div>

      {/* AI Transcript */}
      <div className="px-4 pb-4">
        <div className="bg-muted/30 rounded-lg p-3">
          <p className="text-xs text-muted-foreground mb-1">AI Agent:</p>
          <p className="text-sm text-foreground typing-cursor">
            I'm analyzing the PostgreSQL connection pool. Current active connections: 98/100. 
            Recommending immediate scale-up of the database cluster...
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border flex items-center justify-center gap-4">
        <button
          onClick={() => setIsMuted(!isMuted)}
          className={cn(
            "p-3 rounded-full transition-colors",
            isMuted ? "bg-terminal-red/20 text-terminal-red" : "bg-muted hover:bg-muted/80 text-foreground"
          )}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        <button
          onClick={() => setIsInRoom(false)}
          className="px-6 py-3 bg-terminal-red text-white rounded-full hover:bg-terminal-red/90 transition-colors flex items-center gap-2"
        >
          <Phone className="w-4 h-4" />
          Leave
        </button>
      </div>
    </div>
  );
}
