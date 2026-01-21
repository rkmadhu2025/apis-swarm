import { Mic, MicOff, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceButtonProps {
  isListening: boolean;
  isSpeaking: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export function VoiceButton({ isListening, isSpeaking, onToggle, disabled }: VoiceButtonProps) {
  return (
    <button
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        "relative w-36 h-36 rounded-full transition-all duration-500",
        "flex items-center justify-center",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      {/* Outer glow ring */}
      <div className={cn(
        "absolute inset-0 rounded-full transition-all duration-500",
        isListening
          ? "bg-gradient-to-r from-primary via-aurora-2 to-primary animate-gradient bg-[length:200%_200%] p-[3px]"
          : isSpeaking
          ? "bg-gradient-to-r from-accent via-aurora-3 to-accent animate-gradient bg-[length:200%_200%] p-[3px]"
          : "bg-gradient-to-r from-border to-border p-[2px] hover:from-primary/50 hover:to-aurora-2/50"
      )}>
        <div className="w-full h-full rounded-full bg-background" />
      </div>
      
      {/* Pulse rings when active */}
      {(isListening || isSpeaking) && (
        <>
          <span className={cn(
            "absolute inset-0 rounded-full opacity-30 pulse-ring",
            isListening ? "bg-primary" : "bg-accent"
          )} />
          <span className={cn(
            "absolute inset-4 rounded-full opacity-20 pulse-ring",
            isListening ? "bg-primary" : "bg-accent"
          )} style={{ animationDelay: "0.5s" }} />
        </>
      )}
      
      {/* Inner button */}
      <div className={cn(
        "absolute inset-3 rounded-full flex items-center justify-center transition-all duration-300",
        isListening
          ? "bg-gradient-to-br from-primary/20 to-aurora-2/10"
          : isSpeaking
          ? "bg-gradient-to-br from-accent/20 to-aurora-3/10"
          : "bg-card hover:bg-muted/50"
      )}>
        {/* Icon */}
        <div className="relative z-10">
          {isSpeaking ? (
            <Volume2 className="w-12 h-12 text-accent" />
          ) : isListening ? (
            <Mic className="w-12 h-12 text-primary" />
          ) : (
            <MicOff className="w-12 h-12 text-muted-foreground group-hover:text-primary transition-colors" />
          )}
        </div>
      </div>
      
      {/* Glow effect */}
      {(isListening || isSpeaking) && (
        <div className={cn(
          "absolute inset-0 rounded-full blur-2xl opacity-30",
          isListening ? "bg-primary" : "bg-accent"
        )} />
      )}
    </button>
  );
}