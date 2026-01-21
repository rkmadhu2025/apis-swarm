import { useState } from "react";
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
        "relative w-32 h-32 rounded-full transition-all duration-300",
        "flex items-center justify-center",
        "border-2",
        isListening
          ? "bg-primary/20 border-primary animate-glow-pulse"
          : isSpeaking
          ? "bg-accent/20 border-accent cyan-glow"
          : "bg-card border-border hover:border-primary/50 hover:bg-primary/5",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      {/* Pulse rings when active */}
      {(isListening || isSpeaking) && (
        <>
          <span className={cn(
            "absolute inset-0 rounded-full opacity-30 pulse-ring",
            isListening ? "bg-primary" : "bg-accent"
          )} />
          <span className={cn(
            "absolute inset-2 rounded-full opacity-20 pulse-ring",
            isListening ? "bg-primary" : "bg-accent"
          )} style={{ animationDelay: "0.5s" }} />
        </>
      )}
      
      {/* Icon */}
      <div className="relative z-10">
        {isSpeaking ? (
          <Volume2 className="w-12 h-12 text-accent" />
        ) : isListening ? (
          <Mic className="w-12 h-12 text-primary" />
        ) : (
          <MicOff className="w-12 h-12 text-muted-foreground" />
        )}
      </div>
    </button>
  );
}
