import { useState, useCallback, useRef, useEffect } from "react";
import { VoiceButton } from "./VoiceButton";
import { ChatMessage } from "./ChatMessage";
import { Send, Sparkles, Database, Search, Workflow, Mic, AlertCircle } from "lucide-react";
import { searchKnowledgeBase, getRAGContext, type KnowledgeChunk } from "@/lib/knowledgeBase";
import { parseVoiceCommand, type WorkflowExecution } from "@/lib/n8nWorkflows";
import { executeN8nWorkflow, saveExecution } from "@/lib/n8nService";
import { AudioRecorder, transcribeAudio, getMockTranscription, testWhisperConnection } from "@/lib/whisperService";
import { loadConfig } from "@/lib/selfHostedConfig";
import { toast } from "sonner";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  ragContext?: KnowledgeChunk[];
  workflowExecution?: WorkflowExecution;
}

// Simulated LLM response with RAG context
async function generateResponse(
  userMessage: string, 
  ragContext: string,
  workflowResult?: string
): Promise<string> {
  const config = loadConfig();
  console.log(`[LLM] Using ${config.llm.provider} at ${config.llm.baseUrl}`);
  console.log(`[LLM] Model: ${config.llm.model}`);
  console.log(`[RAG] Context length: ${ragContext.length} chars`);
  
  await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 700));
  
  if (workflowResult) {
    return `I've executed the workflow. Here are the results:\n\n\`\`\`\n${workflowResult}\n\`\`\`\n\nIs there anything else you'd like me to do?`;
  }
  
  const msgLower = userMessage.toLowerCase();
  
  if (msgLower.includes("disk") || msgLower.includes("storage")) {
    return `Based on LinkedEye ITSM documentation, disk monitoring uses the following PromQL expression:

\`\`\`promql
100 - (windows_logical_disk_free_bytes / windows_logical_disk_size_bytes) * 100
\`\`\`

**Default Thresholds:**
- 🔴 Critical: 90%
- 🟡 Warning: 80%

Would you like me to:
1. Check current disk usage across your servers?
2. Create an n8n workflow to alert on disk thresholds?
3. Show the Grafana dashboard for disk metrics?`;
  }
  
  if (msgLower.includes("cpu") || msgLower.includes("processor")) {
    return `For CPU monitoring, LinkedEye uses this PromQL query:

\`\`\`promql
100 - (avg by (instance) (rate(windows_cpu_time_total{mode="idle"}[5m])) * 100)
\`\`\`

**Thresholds:**
- 🔴 Critical: 90%
- 🟡 Warning: 80%

Sustained high CPU can indicate resource contention. Would you like me to check the current CPU metrics or investigate a specific server?`;
  }
  
  if (msgLower.includes("memory") || msgLower.includes("ram")) {
    return `Memory monitoring in LinkedEye calculates physical memory usage:

\`\`\`promql
100 - (windows_os_physical_memory_free_bytes / windows_cs_physical_memory_bytes) * 100
\`\`\`

High memory usage may trigger disk paging. Current thresholds are 80% (warning) and 90% (critical).`;
  }
  
  if (msgLower.includes("kubernetes") || msgLower.includes("pod") || msgLower.includes("k8s") || msgLower.includes("kubectl")) {
    return `I can help with Kubernetes management. Here are common commands:

\`\`\`bash
# Check pod status
kubectl get pods -n production -o wide

# View logs
kubectl logs <pod-name> -n production --tail=100 -f

# Describe pod
kubectl describe pod <pod-name> -n production

# Scale deployment
kubectl scale deployment <name> --replicas=3 -n production

# Rolling restart
kubectl rollout restart deployment <name> -n production
\`\`\`

Would you like me to check the pod status or execute a specific kubectl command?`;
  }
  
  if (msgLower.includes("deploy") || msgLower.includes("rollout") || msgLower.includes("release")) {
    return `I can help with deployments. Available actions:

**Deploy to Environment:**
- Trigger via n8n workflow
- Specify application, environment, and version

**Rollback:**
- Revert to previous version
- Zero-downtime using Kubernetes rolling update

**Check Status:**
\`\`\`bash
kubectl rollout status deployment <name> -n <namespace>
\`\`\`

Which action would you like to perform?`;
  }
  
  if (msgLower.includes("alert") || msgLower.includes("incident") || msgLower.includes("firing")) {
    return `I found information about LinkedEye's multi-tier alerting:

**Alert Severity Levels:**
- 🔴 **Critical**: Immediate action required
- 🟡 **Warning**: Investigation needed
- 🟢 **OK**: Recovered

**Alert Sources:** Prometheus → Alertmanager → n8n → Notifications

Would you like me to show active alerts or create a silence?`;
  }
  
  if (msgLower.includes("troubleshoot") || msgLower.includes("debug") || msgLower.includes("problem") || msgLower.includes("crash")) {
    return `Here's the troubleshooting guide:

**1. Pod CrashLoopBackOff:**
- Check logs: \`kubectl logs <pod> --previous\`
- Verify resource limits
- Check image and command

**2. No Metrics from Target:**
- Verify exporter is running
- Check firewall for port 9182
- Test: \`curl http://<target>:9182/metrics\`

**3. Missing Alerts:**
- Verify Prometheus scrape config
- Check Alertmanager routing

What specific issue are you experiencing?`;
  }
  
  if (msgLower.includes("docker") || msgLower.includes("container")) {
    return `Docker commands I can help with:

\`\`\`bash
# List containers
docker ps -a

# View logs
docker logs <container> --tail=100 -f

# Execute command
docker exec -it <container> /bin/sh

# Resource usage
docker stats

# Docker Compose
docker-compose up -d
docker-compose logs -f <service>
\`\`\`

What would you like to do?`;
  }
  
  return `I'm your DevOps AI assistant powered by RAG from LinkedEye ITSM documentation. I can help you with:

• **Monitoring**: Prometheus metrics, alerts, Grafana dashboards
• **Kubernetes**: Pod management, deployments, scaling, troubleshooting
• **CI/CD**: Pipeline triggers, deployments, rollbacks
• **Docker**: Container management, logs, compose
• **Incidents**: Alert investigation, room creation, notifications

What would you like to know or do?`;
}

export function VoiceChat() {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hello! I'm your DevOps AI Assistant powered by **LinkedEye ITSM** knowledge base with **Whisper STT**. I can help you with:\n\n• Kubernetes & container management\n• Prometheus monitoring & alerts\n• CI/CD pipelines via n8n\n• Infrastructure troubleshooting\n\n🎤 Click the microphone to speak, or type your question below!",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [showRAGPanel, setShowRAGPanel] = useState(false);
  const [lastRAGResults, setLastRAGResults] = useState<KnowledgeChunk[]>([]);
  const [whisperConnected, setWhisperConnected] = useState<boolean | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRecorderRef = useRef<AudioRecorder | null>(null);

  // Check Whisper connection on mount
  useEffect(() => {
    checkWhisperConnection();
  }, []);

  const checkWhisperConnection = async () => {
    const result = await testWhisperConnection();
    setWhisperConnected(result.connected);
    if (result.connected) {
      console.log("[Whisper] Connected, latency:", result.latency, "ms");
    } else {
      console.log("[Whisper] Not connected:", result.error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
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
    
    const workflowMatch = parseVoiceCommand(text);
    let workflowResult: string | undefined;
    let workflowExecution: WorkflowExecution | undefined;
    
    if (workflowMatch) {
      try {
        toast.info(`Executing: ${workflowMatch.workflow.name}`);
        const result = await executeN8nWorkflow(
          workflowMatch.workflow,
          workflowMatch.params
        );
        workflowExecution = result.execution;
        workflowResult = result.execution.output;
        
        saveExecution(result.execution);
        
        if (result.execution.status === "success") {
          toast.success(`${workflowMatch.workflow.name} completed`);
        } else {
          toast.error(result.execution.error || "Workflow failed");
        }
      } catch (error) {
        console.error("[n8n] Workflow execution error:", error);
        toast.error("Failed to execute workflow");
      }
    }

    const response = await generateResponse(text, ragContext, workflowResult);
    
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
  }, []);

  const handleVoiceToggle = useCallback(async () => {
    if (isListening) {
      // Stop recording and transcribe
      setIsListening(false);
      setIsTranscribing(true);
      
      try {
        if (audioRecorderRef.current) {
          const audioBlob = await audioRecorderRef.current.stop();
          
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
              console.error("[Whisper] Transcription failed:", error);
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
        console.error("[Voice] Recording error:", error);
        toast.error("Recording failed");
      } finally {
        setIsTranscribing(false);
        audioRecorderRef.current = null;
      }
    } else {
      // Start recording
      try {
        audioRecorderRef.current = new AudioRecorder();
        await audioRecorderRef.current.start();
        setIsListening(true);
        toast.info("Listening... Click again to stop");
      } catch (error) {
        console.error("[Voice] Microphone error:", error);
        toast.error("Microphone access denied");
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
          <span className="font-medium text-sm">Voice Agent + RAG</span>
          {whisperConnected !== null && (
            <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded ${
              whisperConnected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
            }`}>
              <Mic className="w-3 h-3" />
              {whisperConnected ? "Whisper" : "Demo"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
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
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
