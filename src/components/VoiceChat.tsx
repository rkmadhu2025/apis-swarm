import { useState, useCallback, useRef, useEffect } from "react";
import { VoiceButton } from "./VoiceButton";
import { ChatMessage } from "./ChatMessage";
import { Send, Sparkles, Database, Search, Mic, AlertCircle, Cpu, Volume2, VolumeX } from "lucide-react";
import { searchKnowledgeBase, getRAGContext, type KnowledgeChunk } from "@/lib/knowledgeBase";
import { parseVoiceCommand, type WorkflowExecution } from "@/lib/n8nWorkflows";
import { executeN8nWorkflow } from "@/lib/n8nService";
import { AudioRecorder, transcribeAudio, getMockTranscription, testWhisperConnection } from "@/lib/whisperService";
import { chatWithOllama, testOllamaConnection, type OllamaMessage, type OllamaConnectionStatus } from "@/lib/ollamaService";
import { parseStackStormCommand, executeAction, STACKSTORM_ACTIONS } from "@/lib/stackstormService";
import { loadConfig } from "@/lib/selfHostedConfig";
import { speakWithTTS, stopTTS, testTTSConnection, type TTSProviderStatus } from "@/lib/ttsProviderService";
import { toast } from "sonner";
import { logger } from "@/lib/logger";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  ragContext?: KnowledgeChunk[];
  workflowExecution?: WorkflowExecution;
}

// Fallback mock response when Ollama is unavailable
function getMockResponse(userMessage: string, ragContext: string, workflowResult?: string): string {
  if (workflowResult) {
    return `I've executed the workflow. Here are the results:\n\n\`\`\`\n${workflowResult}\n\`\`\`\n\nIs there anything else you'd like me to do?`;
  }
  
  const msgLower = userMessage.toLowerCase();
  
  if (msgLower.includes("disk") || msgLower.includes("storage")) {
    return `Based on LinkedEye ITSM documentation, disk monitoring uses:

\`\`\`promql
100 - (windows_logical_disk_free_bytes / windows_logical_disk_size_bytes) * 100
\`\`\`

**Thresholds:** Critical: 90%, Warning: 80%`;
  }
  
  if (msgLower.includes("cpu") || msgLower.includes("processor")) {
    return `CPU monitoring PromQL:

\`\`\`promql
100 - (avg by (instance) (rate(windows_cpu_time_total{mode="idle"}[5m])) * 100)
\`\`\`

**Thresholds:** Critical: 90%, Warning: 80%`;
  }
  
  if (msgLower.includes("kubernetes") || msgLower.includes("pod") || msgLower.includes("k8s")) {
    return `Kubernetes commands:

\`\`\`bash
kubectl get pods -n production -o wide
kubectl logs <pod> -n production --tail=100 -f
kubectl describe pod <pod> -n production
kubectl rollout restart deployment <name> -n production
\`\`\``;
  }
  
  if (msgLower.includes("docker") || msgLower.includes("container")) {
    return `Docker commands:

\`\`\`bash
docker ps -a
docker logs <container> --tail=100 -f
docker exec -it <container> /bin/sh
docker stats
\`\`\``;
  }
  
  if (msgLower.includes("stackstorm") || msgLower.includes("st2")) {
    return `StackStorm is an event-driven automation platform. Available actions:

• **kubernetes.get_pods** - List pods in namespace
• **kubernetes.scale_deployment** - Scale deployments
• **docker.container_restart** - Restart containers
• **ansible.playbook** - Run Ansible playbooks
• **core.remote** - Execute remote commands

Say "scale deployment api to 5 replicas" to trigger an action!`;
  }
  
  return `I'm your DevOps AI assistant. I can help with:

• **Monitoring**: Prometheus, Grafana, alerts
• **Kubernetes**: Pods, deployments, troubleshooting
• **CI/CD**: Pipelines via n8n, StackStorm
• **Docker**: Containers, compose
• **Automation**: StackStorm event-driven actions

What would you like to know?`;
}

// Generate response using Ollama or fallback
async function generateResponse(
  userMessage: string, 
  ragContext: string,
  workflowResult?: string,
  ollamaConnected?: boolean
): Promise<string> {
  const config = loadConfig();
  
  // If workflow result, format it nicely
  if (workflowResult) {
    if (ollamaConnected) {
      try {
        const messages: OllamaMessage[] = [
          { role: "user", content: `I executed a workflow and got this result. Please summarize it concisely:\n\n${workflowResult}` }
        ];
        return await chatWithOllama(messages, ragContext);
      } catch (error) {
        logger.warn("[Ollama] Failed to summarize, using raw result");
      }
    }
    return `I've executed the workflow. Here are the results:\n\n\`\`\`\n${workflowResult}\n\`\`\`\n\nIs there anything else you'd like me to do?`;
  }
  
  // Try Ollama if connected
  if (ollamaConnected) {
    try {
      logger.debug(`[Ollama] Generating response with ${config.llm.model}`);
      const messages: OllamaMessage[] = [
        { role: "user", content: userMessage }
      ];
      const response = await chatWithOllama(messages, ragContext);
      return response;
    } catch (error) {
      logger.error("[Ollama] Chat failed", { error });
      toast.error("Ollama unavailable, using fallback");
    }
  }
  
  // Fallback to mock response
  return getMockResponse(userMessage, ragContext, workflowResult);
}

export function VoiceChat() {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hello! I'm your DevOps AI Assistant powered by **Ollama LLM** + **LinkedEye ITSM** RAG + **Whisper STT**. I can help you with:\n\n• Kubernetes & container management\n• Prometheus monitoring & alerts\n• CI/CD pipelines via n8n & StackStorm\n• Infrastructure troubleshooting\n\n🎤 Click the microphone to speak, or type your question below!",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [showRAGPanel, setShowRAGPanel] = useState(false);
  const [lastRAGResults, setLastRAGResults] = useState<KnowledgeChunk[]>([]);
  const [whisperConnected, setWhisperConnected] = useState<boolean | null>(null);
  const [ollamaConnected, setOllamaConnected] = useState<boolean | null>(null);
  const [ttsConnected, setTtsConnected] = useState<boolean | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true); // Auto-speak responses by default for voice chat

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRecorderRef = useRef<AudioRecorder | null>(null);

  // Check connections on mount
  useEffect(() => {
    checkConnections();
  }, []);

  const checkConnections = async () => {
    // Check Whisper
    const whisperResult = await testWhisperConnection();
    setWhisperConnected(whisperResult.connected);

    // Check Ollama
    const ollamaResult = await testOllamaConnection();
    setOllamaConnected(ollamaResult.connected);

    if (ollamaResult.connected) {
      logger.debug("[Ollama] Connected", { models: ollamaResult.models?.length });
      toast.success("Ollama LLM connected");
    } else {
      logger.debug("[Ollama] Not connected", { error: ollamaResult.error });
    }

    // Check TTS
    const ttsResult = await testTTSConnection();
    setTtsConnected(ttsResult.connected);
    if (ttsResult.connected) {
      logger.debug("[TTS] Connected", { provider: ttsResult.provider, quality: ttsResult.quality });
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Speak response using TTS
  const speakResponse = async (text: string) => {
    if (!autoSpeak || !ttsConnected) return;

    // Strip markdown for cleaner speech
    const cleanText = text
      .replace(/#{1,3}\s/g, "") // Remove headers
      .replace(/\*\*/g, "") // Remove bold
      .replace(/`{1,3}[^`]*`{1,3}/g, "") // Remove code blocks
      .replace(/- /g, "") // Remove list markers
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // Extract link text
      .replace(/https?:\/\/[^\s]+/g, "") // Remove URLs
      .trim();

    if (!cleanText) return;

    try {
      await speakWithTTS(cleanText);
    } catch (error) {
      logger.error("[TTS] Failed to speak response", { error });
    }
  };

  const processMessage = useCallback(async (text: string) => {
    if (!text.trim()) return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsSpeaking(true);

    const ragChunks = searchKnowledgeBase(text);
    setLastRAGResults(ragChunks);
    const ragContext = getRAGContext(text);
    
    // Check for n8n workflow command
    const workflowMatch = parseVoiceCommand(text);
    let workflowResult: string | undefined;
    let workflowExecution: WorkflowExecution | undefined;
    
    if (workflowMatch) {
      try {
        toast.info(`Executing: ${workflowMatch.workflow.name}`, {
          description: `Parameters: ${JSON.stringify(workflowMatch.params)}`,
        });
        const result = await executeN8nWorkflow(
          workflowMatch.workflow,
          workflowMatch.params
        );
        workflowExecution = result.execution;
        workflowResult = result.execution.output;

        // saveExecution is now called inside executeN8nWorkflow

        if (result.execution.status === "success") {
          toast.success(`${workflowMatch.workflow.name} completed`, {
            description: `Duration: ${
              result.execution.completedAt
                ? Math.round((result.execution.completedAt.getTime() - result.execution.startedAt.getTime()) / 1000)
                : 0
            }s`,
          });
        } else {
          toast.error(result.execution.error || "Workflow failed", {
            description: "Check n8n workflows configuration",
          });
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : "Unknown error";
        logger.error("[n8n] Workflow execution error", { error: errorMsg });
        toast.error("Failed to execute workflow", {
          description: errorMsg,
        });
      }
    }
    
    // Check for StackStorm action
    const config = loadConfig();
    if (!workflowMatch && config.stackstorm.enabled) {
      const st2Match = parseStackStormCommand(text);
      if (st2Match) {
        try {
          toast.info(`StackStorm: ${st2Match.action.name}`);
          const execution = await executeAction(
            { apiUrl: config.stackstorm.apiUrl, apiKey: config.stackstorm.apiKey },
            st2Match.action.name,
            st2Match.params
          );
          workflowResult = JSON.stringify(execution.result, null, 2);
          toast.success(`StackStorm action completed`);
        } catch (error) {
          logger.error("[StackStorm] Action error", { error });
        }
      }
    }

    // Generate response using Ollama or fallback
    const response = await generateResponse(text, ragContext, workflowResult, ollamaConnected ?? false);
    
    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: response,
      ragContext: ragChunks,
      workflowExecution,
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setIsSpeaking(false);
    setTimeout(scrollToBottom, 100);

    // Speak the response if auto-speak is enabled
    if (autoSpeak && ttsConnected) {
      speakResponse(response);
    }
  }, [ollamaConnected, autoSpeak, ttsConnected]);

  const handleVoiceToggle = useCallback(async () => {
    if (isListening) {
      // Stop recording and transcribe
      setIsListening(false);
      setIsTranscribing(true);

      const recorder = audioRecorderRef.current;
      audioRecorderRef.current = null; // Clear ref immediately to prevent double-stop

      try {
        if (recorder) {
          const audioBlob = await recorder.stop();

          if (audioBlob.size < 1000) {
            toast.warning("Recording too short. Please try again.");
            setIsTranscribing(false);
            return;
          }

          // Try real Whisper transcription, fallback to mock
          let transcription;
          if (whisperConnected) {
            try {
              transcription = await transcribeAudio(audioBlob);
              toast.success("Speech recognized");
            } catch (error) {
              logger.error("[Whisper] Transcription failed", { error });
              toast.error("Whisper unavailable, using demo");
              transcription = getMockTranscription();
            }
          } else {
            transcription = getMockTranscription();
            toast.info(`Demo: "${transcription.text}"`);
          }

          if (transcription.text) {
            await processMessage(transcription.text);
          }
        }
      } catch (error) {
        logger.error("[Voice] Recording error", { error });
        toast.error("Recording failed");
      } finally {
        setIsTranscribing(false);
      }
    } else {
      // Start recording
      try {
        const recorder = new AudioRecorder();
        await recorder.start();
        audioRecorderRef.current = recorder;
        setIsListening(true);
        toast.info("Listening... Click again to stop");
      } catch (error) {
        logger.error("[Voice] Microphone error", { error });
        toast.error("Microphone access denied");
        audioRecorderRef.current = null;
      }
    }
  }, [isListening, whisperConnected, processMessage]);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    processMessage(inputText);
    setInputText("");
  };

  return (
    <div className="terminal-card h-[600px] flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="font-medium text-sm">Voice Agent</span>
          {ollamaConnected !== null && (
            <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded ${
              ollamaConnected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
            }`}>
              <Cpu className="w-3 h-3" />
              {ollamaConnected ? "Ollama" : "Mock"}
            </span>
          )}
          {whisperConnected !== null && (
            <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded ${
              whisperConnected ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground"
            }`}>
              <Mic className="w-3 h-3" />
              {whisperConnected ? "STT" : "Demo"}
            </span>
          )}
          {ttsConnected !== null && (
            <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded ${
              ttsConnected ? "bg-green-500/20 text-green-400" : "bg-muted text-muted-foreground"
            }`}>
              <Volume2 className="w-3 h-3" />
              {ttsConnected ? "TTS" : "No TTS"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setAutoSpeak(!autoSpeak)}
            className={`p-1.5 rounded transition-colors ${
              autoSpeak ? "bg-green-500/20 text-green-400" : "text-muted-foreground hover:text-foreground"
            }`}
            title={autoSpeak ? "Auto-speak enabled (click to disable)" : "Auto-speak disabled (click to enable)"}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setShowRAGPanel(!showRAGPanel)}
            className={`p-1.5 rounded transition-colors ${
              showRAGPanel ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
            title="Toggle RAG Context"
          >
            <Database className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-muted-foreground">
            {isListening ? "🎤 Listening..." : isTranscribing ? "🔄 Transcribing..." : isSpeaking ? "🔊 Processing..." : "Ready"}
          </span>
        </div>
      </div>

      {/* RAG Context Panel */}
      {showRAGPanel && lastRAGResults.length > 0 && (
        <div className="p-3 border-b border-border bg-muted/30 max-h-40 overflow-y-auto">
          <div className="flex items-center gap-2 mb-2">
            <Search className="w-3 h-3 text-primary" />
            <span className="text-xs font-medium text-primary">RAG Context ({lastRAGResults.length} chunks)</span>
          </div>
          <div className="space-y-1">
            {lastRAGResults.map((chunk) => (
              <div key={chunk.id} className="text-xs p-2 bg-background/50 rounded border border-border/50">
                <span className="text-primary font-medium">{chunk.category}</span>
                <span className="text-muted-foreground mx-1">›</span>
                <span className="text-foreground">{chunk.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            role={message.role}
            content={message.content}
          />
        ))}
        {(isSpeaking || isTranscribing) && (
          <ChatMessage
            role="assistant"
            content={isTranscribing ? "Transcribing speech..." : "Searching knowledge base..."}
            isTyping
          />
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Voice Button & Input */}
      <div className="p-6 border-t border-border bg-muted/20">
        <div className="flex flex-col items-center gap-4">
          <VoiceButton
            isListening={isListening}
            isSpeaking={isSpeaking || isTranscribing}
            onToggle={handleVoiceToggle}
            disabled={isTranscribing}
          />
          <p className="text-xs text-muted-foreground text-center">
            {isListening 
              ? "🎤 Speak now... Click to stop" 
              : isTranscribing
              ? "🔄 Transcribing with Whisper..."
              : whisperConnected 
              ? "Click to start voice input (Whisper STT)" 
              : "Click to start voice input (Demo mode)"}
          </p>
          {!whisperConnected && whisperConnected !== null && (
            <p className="text-xs text-terminal-amber flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              Configure Whisper URL in settings for real STT
            </p>
          )}
        </div>

        {/* Text input fallback */}
        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder='Try: "Check pod status" or "disk usage alerts"'
            className="flex-1 bg-muted border border-border rounded-lg px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <button
            onClick={handleSendMessage}
            disabled={isSpeaking || isTranscribing}
            className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            aria-label="Send text message"
          >
            <Send className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
