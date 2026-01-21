import { cn } from "@/lib/utils";
import { Bot, User } from "lucide-react";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  isTyping?: boolean;
}

export function ChatMessage({ role, content, isTyping }: ChatMessageProps) {
  const isAssistant = role === "assistant";

  return (
    <div className={cn(
      "flex gap-3 p-4",
      isAssistant ? "bg-muted/20" : "bg-transparent"
    )}>
      <div className={cn(
        "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
        isAssistant ? "bg-primary/20" : "bg-accent/20"
      )}>
        {isAssistant ? (
          <Bot className="w-4 h-4 text-primary" />
        ) : (
          <User className="w-4 h-4 text-accent" />
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-muted-foreground mb-1">
          {isAssistant ? "DevOps Agent" : "You"}
        </p>
        <p className={cn(
          "text-sm text-foreground",
          isTyping && "typing-cursor"
        )}>
          {content}
        </p>
      </div>
    </div>
  );
}
