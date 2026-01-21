import { useState, useCallback, useRef } from "react";
import { VoiceButton } from "./VoiceButton";
import { ChatMessage } from "./ChatMessage";
import { Send, Sparkles, Database, Search, Workflow } from "lucide-react";
import { searchKnowledgeBase, getRAGContext, type KnowledgeChunk } from "@/lib/knowledgeBase";
import { parseVoiceCommand, type WorkflowExecution } from "@/lib/n8nWorkflows";
import { executeN8nWorkflow, saveExecution } from "@/lib/n8nService";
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
  // In real implementation, this would call your self-hosted LLM (Ollama, vLLM, etc.)
  const config = loadConfig();
  console.log(`[LLM] Using ${config.llm.provider} at ${config.llm.baseUrl}`);
  console.log(`[LLM] Model: ${config.llm.model}`);
  console.log(`[RAG] Context length: ${ragContext.length} chars`);
  
  // Simulate LLM response delay
  await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));
  
  if (workflowResult) {
    return `I've executed the workflow. Here are the results:\n\n\`\`\`\n${workflowResult}\n\`\`\`\n\nIs there anything else you'd like me to do?`;
  }
  
  // Context-aware responses based on RAG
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
  
  if (msgLower.includes("kubernetes") || msgLower.includes("pod") || msgLower.includes("k8s")) {
    return `I can help with Kubernetes management. Here are common commands:

\`\`\`bash
# Check pod status
kubectl get pods -n production -o wide

# View logs
kubectl logs <pod-name> -n production --tail=100 -f

# Describe pod
kubectl describe pod <pod-name> -n production
\`\`\`

Would you like me to check the pod status or execute a specific kubectl command?`;
  }
  
  if (msgLower.includes("alert") || msgLower.includes("incident")) {
    return `I found information about LinkedEye's multi-tier alerting:

**Alert Severity Levels:**
- 🔴 **Critical**: Immediate action required
- 🟡 **Warning**: Investigation needed
- 🟢 **OK**: Recovered

**Alert Sources:** Prometheus → Alertmanager → n8n → Notifications

Would you like me to show active alerts or create a silence?`;
  }
  
  if (msgLower.includes("troubleshoot") || msgLower.includes("debug") || msgLower.includes("problem")) {
    return `Here's the LinkedEye troubleshooting guide:

**1. No Metrics from Target:**
- Verify exporter is running: \`Get-Service windows_exporter\`
- Check firewall for port 9182
- Test: \`curl http://<target>:9182/metrics\`

**2. Missing Alerts:**
- Verify Prometheus scrape config
- Check Alertmanager routing
- Review notification receivers

What specific issue are you experiencing?`;
  }
  
  // Default response
  return `I'm your DevOps AI assistant powered by RAG from LinkedEye ITSM documentation. I can help you with:

• **Monitoring**: Prometheus metrics, alerts, Grafana dashboards
• **Kubernetes**: Pod management, deployments, scaling
• **CI/CD**: Pipeline triggers, deployments, rollbacks
• **Incidents**: Alert investigation, room creation, notifications

What would you like to know or do?`;
}

export function VoiceChat() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hello! I'm your DevOps AI Assistant powered by **LinkedEye ITSM** knowledge base. I can help you with:\n\n• Kubernetes & container management\n• Prometheus monitoring & alerts\n• CI/CD pipelines via n8n\n• Infrastructure troubleshooting\n\nTry asking about disk alerts, pod status, or say \"deploy to production\"!",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [showRAGPanel, setShowRAGPanel] = useState(false);
  const [lastRAGResults, setLastRAGResults] = useState<KnowledgeChunk[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const processMessage = useCallback(async (text: string) => {
    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsSpeaking(true);

    // Search knowledge base (RAG)
    const ragChunks = searchKnowledgeBase(text);
    setLastRAGResults(ragChunks);
    const ragContext = getRAGContext(text);
    
    // Check if this is a workflow command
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
        
        // Save to execution history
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

    // Generate LLM response with RAG context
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

  const handleVoiceToggle = useCallback(() => {
    if (isListening) {
      setIsListening(false);
      // Simulate voice recognition result
      setTimeout(() => {
        processMessage("Check the status of our Kubernetes cluster");
      }, 500);
    } else {
      setIsListening(true);
    }
  }, [isListening, processMessage]);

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
            {isListening ? "🎤 Listening..." : isSpeaking ? "🔊 Processing..." : "Ready"}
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
        {isSpeaking && (
          <ChatMessage
            role="assistant"
            content="Searching knowledge base..."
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
            isSpeaking={isSpeaking}
            onToggle={handleVoiceToggle}
          />
          <p className="text-xs text-muted-foreground text-center">
            {isListening 
              ? "Speak now... Click to stop" 
              : "Click to start voice input (Whisper STT)"}
          </p>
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
            disabled={isSpeaking}
            className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
