import { useState, useCallback } from "react";
import { VoiceButton } from "./VoiceButton";
import { ChatMessage } from "./ChatMessage";
import { Send, Sparkles } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const DEMO_RESPONSES = [
  "I can help you with that! Let me check the Kubernetes cluster status. All pods are running healthy in the production namespace.",
  "Analyzing the Jenkins pipeline logs... I found 3 failed builds in the last 24 hours. Would you like me to show the error details?",
  "The Prometheus metrics show a CPU spike at 14:32 UTC. Grafana alerts were triggered for the api-gateway service.",
  "I've reviewed the Terraform state. Your AWS infrastructure has 47 resources provisioned across 3 regions.",
];

export function VoiceChat() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hello! I'm your DevOps AI Assistant. I can help you with Kubernetes, Docker, CI/CD pipelines, monitoring, and infrastructure management. How can I assist you today?",
    },
  ]);
  const [inputText, setInputText] = useState("");

  const handleVoiceToggle = useCallback(() => {
    if (isListening) {
      setIsListening(false);
      // Simulate voice recognition result
      setTimeout(() => {
        const userMessage: Message = {
          id: Date.now().toString(),
          role: "user",
          content: "Check the status of our Kubernetes cluster",
        };
        setMessages((prev) => [...prev, userMessage]);
        
        // Simulate AI response
        setIsSpeaking(true);
        setTimeout(() => {
          const response = DEMO_RESPONSES[Math.floor(Math.random() * DEMO_RESPONSES.length)];
          setMessages((prev) => [
            ...prev,
            { id: (Date.now() + 1).toString(), role: "assistant", content: response },
          ]);
          setIsSpeaking(false);
        }, 2000);
      }, 500);
    } else {
      setIsListening(true);
    }
  }, [isListening]);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: inputText,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputText("");

    // Simulate AI response
    setIsSpeaking(true);
    setTimeout(() => {
      const response = DEMO_RESPONSES[Math.floor(Math.random() * DEMO_RESPONSES.length)];
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), role: "assistant", content: response },
      ]);
      setIsSpeaking(false);
    }, 1500);
  };

  return (
    <div className="terminal-card h-[600px] flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="font-medium text-sm">Voice Agent</span>
        </div>
        <span className="text-xs font-mono text-muted-foreground">
          {isListening ? "Listening..." : isSpeaking ? "Speaking..." : "Ready"}
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            role={message.role}
            content={message.content}
          />
        ))}
        {isSpeaking && (
          <ChatMessage
            role="assistant"
            content="Analyzing..."
            isTyping
          />
        )}
      </div>

      {/* Voice Button & Input */}
      <div className="p-6 border-t border-border bg-muted/20">
        <div className="flex flex-col items-center gap-4">
          <VoiceButton
            isListening={isListening}
            isSpeaking={isSpeaking}
            onToggle={handleVoiceToggle}
          />
          <p className="text-xs text-muted-foreground text-center">
            {isListening 
              ? "Speak now... Click to stop" 
              : "Click to start voice input"}
          </p>
        </div>

        {/* Text input fallback */}
        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder="Or type your message..."
            className="flex-1 bg-muted border border-border rounded-lg px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <button
            onClick={handleSendMessage}
            className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
