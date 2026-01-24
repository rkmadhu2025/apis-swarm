import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, User, Loader2, Sparkles, Terminal, ExternalLink, Trash2, Cloud, Server, Database, Shield, Cpu, Network, Settings, Brain, Filter, Mic, MicOff, Volume2, VolumeX, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { AudioRecorder, transcribeAudio, testWhisperConnection, getMockTranscription } from "@/lib/whisperService";
import { speakWithTTS, stopTTS, testTTSConnection, isTTSPlaying, type TTSProviderStatus } from "@/lib/ttsProviderService";
import { logger } from "@/lib/logger";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/devops-chat`;

// Generate unique session ID
const generateSessionId = () => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Tool categories with icons
const CATEGORIES = [
  { id: "all", label: "All Tools", icon: Filter },
  { id: "Cloud", label: "Cloud", icon: Cloud },
  { id: "DevOps", label: "DevOps", icon: Server },
  { id: "DB", label: "Database", icon: Database },
  { id: "Security", label: "Security", icon: Shield },
  { id: "DevSecOps", label: "DevSecOps", icon: Shield },
  { id: "Infra", label: "Infrastructure", icon: Cpu },
  { id: "OnPrem-Network", label: "Network", icon: Network },
  { id: "Management", label: "Management", icon: Settings },
  { id: "AI-Chatbot", label: "AI/ML", icon: Brain },
] as const;

// Quick suggestion chips
const SUGGESTIONS = [
  "Compare Kubernetes vs Docker Swarm",
  "Best practices for CI/CD pipelines",
  "How does Terraform work?",
  "Explain Prometheus monitoring",
  "What is a service mesh?",
];

export function DevOpsChatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(generateSessionId);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [whisperConnected, setWhisperConnected] = useState<boolean | null>(null);
  const [ttsStatus, setTtsStatus] = useState<TTSProviderStatus | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const audioRecorderRef = useRef<AudioRecorder | null>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Check Whisper and TTS connection on mount
  useEffect(() => {
    const checkConnections = async () => {
      // Check Whisper
      const whisperResult = await testWhisperConnection();
      setWhisperConnected(whisperResult.connected);
      if (whisperResult.connected) {
        logger.debug("[DevOpsChatbot] Whisper connected", { latency: whisperResult.latency });
      }
      
      // Check TTS
      const ttsResult = await testTTSConnection();
      setTtsStatus(ttsResult);
      if (ttsResult.connected) {
        logger.debug("[DevOpsChatbot] TTS connected", { provider: ttsResult.provider, quality: ttsResult.quality });
      }
    };
    checkConnections();
  }, []);

  // Speak message handler
  const handleSpeak = async (messageId: string, content: string) => {
    if (isSpeaking && speakingMessageId === messageId) {
      // Stop current speech
      stopTTS();
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      return;
    }

    // Stop any current speech first
    if (isSpeaking) {
      stopTTS();
    }

    // Strip markdown for cleaner speech
    const cleanText = content
      .replace(/#{1,3}\s/g, "") // Remove headers
      .replace(/\*\*/g, "") // Remove bold
      .replace(/- /g, "") // Remove list markers
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // Extract link text
      .replace(/https?:\/\/[^\s]+/g, "") // Remove URLs
      .trim();

    if (!cleanText) {
      toast.error("No text to speak");
      return;
    }

    try {
      setIsSpeaking(true);
      setSpeakingMessageId(messageId);
      
      const success = await speakWithTTS(cleanText);
      
      if (!success) {
        toast.error("TTS not available - check self-hosted Piper or add ElevenLabs API key");
      }
    } catch (error) {
      console.error("[DevOpsChatbot] TTS error:", error);
      toast.error("Failed to speak response");
    } finally {
      setIsSpeaking(false);
      setSpeakingMessageId(null);
    }
  };

  // Voice recording handler
  const handleVoiceToggle = async () => {
    if (isLoading || isTranscribing) return;

    if (isRecording) {
      // Stop recording
      setIsRecording(false);
      if (audioRecorderRef.current) {
        try {
          setIsTranscribing(true);
          const audioBlob = await audioRecorderRef.current.stop();
          
          let transcription;
          if (whisperConnected) {
            transcription = await transcribeAudio(audioBlob);
          } else {
            // Use mock for demo
            transcription = getMockTranscription();
            toast.info("Using demo transcription (Whisper not connected)");
          }
          
          if (transcription.text.trim()) {
            handleSend(transcription.text.trim());
          }
        } catch (error) {
          console.error("[DevOpsChatbot] Transcription error:", error);
          toast.error("Failed to transcribe audio");
        } finally {
          setIsTranscribing(false);
          audioRecorderRef.current = null;
        }
      }
    } else {
      // Start recording
      try {
        audioRecorderRef.current = new AudioRecorder();
        await audioRecorderRef.current.start();
        setIsRecording(true);
        toast.info("Listening... Click again to stop");
      } catch (error) {
        console.error("[DevOpsChatbot] Recording error:", error);
        toast.error("Microphone access denied");
        audioRecorderRef.current = null;
      }
    }
  };

  // Stream chat response
  const streamChat = useCallback(async (userMessages: Message[], category: string) => {
    const response = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({
        messages: userMessages.map(m => ({ role: m.role, content: m.content })),
        sessionId,
        category: category !== "all" ? category : undefined,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error("Rate limit exceeded. Please wait a moment.");
      }
      if (response.status === 402) {
        throw new Error("API credits exhausted.");
      }
      throw new Error("Failed to get response");
    }

    if (!response.body) throw new Error("No response body");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let fullContent = "";

    // Create assistant message placeholder
    const assistantId = `assistant_${Date.now()}`;
    setMessages(prev => [...prev, {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: new Date(),
    }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        let line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);

        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") break;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            fullContent += content;
            setMessages(prev => prev.map(m => 
              m.id === assistantId ? { ...m, content: fullContent } : m
            ));
          }
        } catch {
          buffer = line + "\n" + buffer;
          break;
        }
      }
    }

    return fullContent;
  }, [sessionId, selectedCategory]);

  const handleSend = async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText || isLoading) return;

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const responseContent = await streamChat([...messages, userMessage], selectedCategory);
      
      // Auto-speak if enabled
      if (autoSpeak && responseContent) {
        const assistantMsg = messages.find(m => m.role === "assistant" && m.content === responseContent);
        if (assistantMsg) {
          handleSpeak(assistantMsg.id, responseContent);
        } else {
          // Speak the response directly
          handleSpeak(`assistant_${Date.now()}`, responseContent);
        }
      }
    } catch (error) {
      console.error("Chat error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to send message");
      // Remove the placeholder assistant message on error
      setMessages(prev => prev.filter(m => m.role !== "assistant" || m.content !== ""));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  // Format markdown-like content
  const formatContent = (content: string) => {
    // Simple markdown formatting
    return content
      .split("\n")
      .map((line, i) => {
        // Headers
        if (line.startsWith("### ")) {
          return <h4 key={i} className="text-sm font-semibold text-foreground mt-3 mb-1">{line.slice(4)}</h4>;
        }
        if (line.startsWith("## ")) {
          return <h3 key={i} className="text-base font-semibold text-foreground mt-4 mb-2">{line.slice(3)}</h3>;
        }
        if (line.startsWith("# ")) {
          return <h2 key={i} className="text-lg font-bold text-foreground mt-4 mb-2">{line.slice(2)}</h2>;
        }
        // Bold
        if (line.startsWith("**") && line.endsWith("**")) {
          return <p key={i} className="font-semibold text-foreground">{line.slice(2, -2)}</p>;
        }
        // List items
        if (line.startsWith("- ")) {
          return <li key={i} className="ml-4 text-muted-foreground">{line.slice(2)}</li>;
        }
        // Links
        if (line.includes("http")) {
          const urlMatch = line.match(/(https?:\/\/[^\s]+)/);
          if (urlMatch) {
            const url = urlMatch[1];
            const beforeUrl = line.slice(0, line.indexOf(url));
            const afterUrl = line.slice(line.indexOf(url) + url.length);
            return (
              <p key={i} className="text-muted-foreground">
                {beforeUrl}
                <a 
                  href={url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  {url.length > 50 ? url.slice(0, 50) + "..." : url}
                  <ExternalLink className="w-3 h-3" />
                </a>
                {afterUrl}
              </p>
            );
          }
        }
        // Empty lines
        if (line.trim() === "") {
          return <br key={i} />;
        }
        // Regular text
        return <p key={i} className="text-muted-foreground">{line}</p>;
      });
  };

  return (
    <div className="flex flex-col h-[600px] glass-card rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-aurora-1/20 to-aurora-2/20">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-aurora-1 to-aurora-2 flex items-center justify-center">
              <Terminal className="w-5 h-5 text-white" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-background flex items-center justify-center">
              <Sparkles className="w-2 h-2 text-white" />
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">DevOps Assistant</h3>
            <p className="text-xs text-muted-foreground">RAG-powered with 50+ tools knowledge</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Auto-speak toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAutoSpeak(!autoSpeak)}
            className={`text-muted-foreground hover:text-foreground ${autoSpeak ? "text-aurora-1" : ""}`}
            title={autoSpeak ? "Auto-speak enabled" : "Auto-speak disabled"}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearChat}
            className="text-muted-foreground hover:text-foreground"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="px-4 py-2 border-b border-white/10 overflow-x-auto">
        <div className="flex gap-1.5 min-w-max">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            const isSelected = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-gradient-to-r from-aurora-1 to-aurora-2 text-white"
                    : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {category.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-8"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-aurora-1/30 to-aurora-2/30 flex items-center justify-center">
                <Bot className="w-8 h-8 text-aurora-1" />
              </div>
              <h4 className="text-lg font-semibold text-foreground mb-2">
                Ask me anything about DevOps
              </h4>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                I have knowledge about 50+ tools including Kubernetes, Docker, Terraform, Jenkins, and more.
              </p>
              
              {/* Suggestion chips */}
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((suggestion, i) => (
                  <motion.button
                    key={suggestion}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                    onClick={() => handleSend(suggestion)}
                    className="px-3 py-1.5 text-xs rounded-full bg-white/5 border border-white/10 text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors"
                  >
                    {suggestion}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          <AnimatePresence mode="popLayout">
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
              >
                <div 
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    message.role === "user" 
                      ? "bg-gradient-to-br from-aurora-2 to-aurora-3" 
                      : "bg-gradient-to-br from-aurora-1 to-aurora-2"
                  }`}
                  aria-hidden="true"
                >
                  {message.role === "user" ? (
                    <User className="w-4 h-4 text-white" />
                  ) : (
                    <Bot className="w-4 h-4 text-white" />
                  )}
                </div>
                <div className={`flex-1 max-w-[80%] ${message.role === "user" ? "text-right" : ""}`}>
                  <div className={`inline-block px-4 py-3 rounded-2xl ${
                    message.role === "user"
                      ? "bg-gradient-to-br from-aurora-2/30 to-aurora-3/30 text-foreground"
                      : "bg-white/5 border border-white/10"
                  }`}>
                    {message.role === "user" ? (
                      <p className="text-sm">{message.content}</p>
                    ) : message.content ? (
                      <div className="text-sm space-y-1">
                        {formatContent(message.content)}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-aurora-1" />
                        <span className="text-sm text-muted-foreground">Thinking...</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Message footer with timestamp and TTS button */}
                  <div className={`flex items-center gap-2 mt-1 px-2 ${message.role === "user" ? "justify-end" : ""}`}>
                    <p className="text-[10px] text-muted-foreground">
                      {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                    
                    {/* TTS button for assistant messages */}
                    {message.role === "assistant" && message.content && (
                      <button
                        onClick={() => handleSpeak(message.id, message.content)}
                        className={`p-1 rounded-md transition-all ${
                          speakingMessageId === message.id
                            ? "bg-aurora-1/20 text-aurora-1"
                            : "hover:bg-white/10 text-muted-foreground hover:text-foreground"
                        }`}
                        title={speakingMessageId === message.id ? "Stop speaking" : "Speak response"}
                      >
                        {speakingMessageId === message.id ? (
                          <Square className="w-3 h-3" />
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t border-white/10">
        <div className="flex gap-2">
          {/* Voice Button */}
          <Button
            onClick={handleVoiceToggle}
            disabled={isLoading || isTranscribing}
            variant="outline"
            className={`rounded-xl px-3 transition-all ${
              isRecording 
                ? "bg-red-500/20 border-red-500/50 text-red-400 animate-pulse" 
                : "border-white/10 hover:bg-white/5"
            }`}
            title={whisperConnected ? "Voice input (Whisper connected)" : "Voice input (demo mode)"}
          >
            {isTranscribing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isRecording ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </Button>
          
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isRecording ? "Listening..." : "Ask about Kubernetes, Docker, CI/CD..."}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-aurora-1/50 resize-none text-sm"
              rows={1}
              disabled={isLoading || isRecording}
            />
          </div>
          <Button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading || isRecording}
            className="bg-gradient-to-r from-aurora-1 to-aurora-2 hover:opacity-90 rounded-xl px-4"
            aria-label="Send message"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="w-4 h-4" aria-hidden="true" />
            )}
          </Button>
        </div>
        
        {/* Voice status indicator */}
        {(isRecording || isTranscribing) && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center gap-2 mt-2 text-xs text-muted-foreground"
          >
            {isRecording && (
              <>
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span>Recording... Click mic to stop</span>
              </>
            )}
            {isTranscribing && (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Transcribing audio...</span>
              </>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
