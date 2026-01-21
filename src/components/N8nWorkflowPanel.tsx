import { useState, useEffect, useCallback } from "react";
import { 
  Workflow, 
  Play, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ChevronRight,
  Zap,
  Server,
  Container,
  GitBranch,
  Bell,
  Wifi,
  WifiOff,
  RefreshCw,
  Settings,
  X
} from "lucide-react";
import { N8N_WORKFLOWS, type N8nWorkflow, type WorkflowParameter } from "@/lib/n8nWorkflows";
import { 
  executeN8nWorkflow, 
  testN8nConnection, 
  saveExecution,
  type N8nConnectionStatus,
  type N8nExecutionResult 
} from "@/lib/n8nService";
import { loadConfig } from "@/lib/selfHostedConfig";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const categoryIcons: Record<string, React.ReactNode> = {
  kubernetes: <Container className="w-4 h-4" />,
  deployment: <Server className="w-4 h-4" />,
  cicd: <GitBranch className="w-4 h-4" />,
  monitoring: <Zap className="w-4 h-4" />,
  incident: <Bell className="w-4 h-4" />,
};

const categoryColors: Record<string, string> = {
  kubernetes: "text-accent",
  deployment: "text-primary",
  cicd: "text-terminal-amber",
  monitoring: "text-primary",
  incident: "text-terminal-red",
};

interface ExecutionState {
  id: string;
  name: string;
  status: "pending" | "running" | "success" | "failed";
  output?: string;
  error?: string;
}

interface WorkflowModalProps {
  workflow: N8nWorkflow;
  onClose: () => void;
  onExecute: (params: Record<string, any>) => void;
  isExecuting: boolean;
}

function WorkflowExecuteModal({ workflow, onClose, onExecute, isExecuting }: WorkflowModalProps) {
  const [params, setParams] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    workflow.parameters?.forEach(p => {
      if (p.default !== undefined) {
        initial[p.name] = p.default;
      }
    });
    return initial;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onExecute(params);
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-background border border-border rounded-lg shadow-lg max-w-md w-full">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Play className="w-4 h-4 text-primary" />
            <span className="font-medium">Execute: {workflow.name}</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <p className="text-sm text-muted-foreground">{workflow.description}</p>
          
          {workflow.parameters && workflow.parameters.length > 0 && (
            <div className="space-y-3">
              {workflow.parameters.map(param => (
                <ParameterInput
                  key={param.name}
                  param={param}
                  value={params[param.name]}
                  onChange={(v) => setParams(prev => ({ ...prev, [param.name]: v }))}
                />
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="text-xs text-muted-foreground font-mono">
              POST {workflow.webhookPath}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isExecuting}
                className="flex items-center gap-2 px-4 py-1.5 bg-primary text-primary-foreground rounded text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
              >
                {isExecuting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Executing...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Execute
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ParameterInputProps {
  param: WorkflowParameter;
  value: any;
  onChange: (value: any) => void;
}

function ParameterInput({ param, value, onChange }: ParameterInputProps) {
  const inputClass = "w-full bg-muted border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary";

  return (
    <div className="space-y-1">
      <label className="flex items-center gap-1 text-sm font-medium">
        {param.name}
        {param.required && <span className="text-terminal-red">*</span>}
      </label>
      <p className="text-xs text-muted-foreground">{param.description}</p>
      
      {param.type === "select" && param.options ? (
        <select
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
          required={param.required}
        >
          <option value="">Select...</option>
          {param.options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      ) : param.type === "number" ? (
        <input
          type="number"
          value={value || ""}
          onChange={(e) => onChange(Number(e.target.value))}
          className={inputClass}
          required={param.required}
        />
      ) : param.type === "boolean" ? (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value || false}
            onChange={(e) => onChange(e.target.checked)}
            className="rounded border-border"
          />
          <span className="text-sm">Enabled</span>
        </label>
      ) : (
        <input
          type="text"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
          required={param.required}
          maxLength={100}
        />
      )}
    </div>
  );
}

interface WorkflowCardProps {
  workflow: N8nWorkflow;
  onExecute: (workflow: N8nWorkflow) => void;
  isConnected: boolean;
}

function WorkflowCard({ workflow, onExecute, isConnected }: WorkflowCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-border rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-3 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg bg-background", categoryColors[workflow.category])}>
            {categoryIcons[workflow.category]}
          </div>
          <div>
            <p className="font-medium text-sm">{workflow.name}</p>
            <p className="text-xs text-muted-foreground">{workflow.description}</p>
          </div>
        </div>
        <ChevronRight className={cn(
          "w-4 h-4 text-muted-foreground transition-transform",
          expanded && "rotate-90"
        )} />
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-3">
          {workflow.parameters && workflow.parameters.length > 0 && (
            <div className="bg-background rounded p-2 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Parameters:</p>
              {workflow.parameters.map(param => (
                <div key={param.name} className="flex items-center justify-between text-xs">
                  <span className="font-mono text-foreground">
                    {param.name}
                    {param.required && <span className="text-terminal-red">*</span>}
                  </span>
                  <span className="text-muted-foreground">
                    {param.type}
                    {param.default !== undefined && ` = ${param.default}`}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-3 text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {workflow.estimatedDuration}
              </span>
              <span className="font-mono text-primary/70">
                {workflow.webhookPath}
              </span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onExecute(workflow);
              }}
              disabled={!isConnected}
              className="flex items-center gap-1 px-3 py-1 bg-primary text-primary-foreground rounded text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title={!isConnected ? "Not connected to n8n" : "Execute workflow"}
            >
              <Play className="w-3 h-3" />
              Execute
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function N8nWorkflowPanel() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [executions, setExecutions] = useState<ExecutionState[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<N8nConnectionStatus | null>(null);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState<N8nWorkflow | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const categories = ["all", ...new Set(N8N_WORKFLOWS.map(w => w.category))];
  
  const filteredWorkflows = selectedCategory === "all" 
    ? N8N_WORKFLOWS 
    : N8N_WORKFLOWS.filter(w => w.category === selectedCategory);

  // Check connection on mount
  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = useCallback(async () => {
    setIsCheckingConnection(true);
    const status = await testN8nConnection();
    setConnectionStatus(status);
    setIsCheckingConnection(false);
    
    if (status.connected) {
      toast.success(`Connected to n8n${status.version ? ` v${status.version}` : ""}`);
    }
  }, []);

  const handleExecute = async (params: Record<string, any>) => {
    if (!selectedWorkflow) return;

    const execId = Date.now().toString();
    const execState: ExecutionState = {
      id: execId,
      name: selectedWorkflow.name,
      status: "running",
    };
    
    setExecutions(prev => [execState, ...prev.slice(0, 9)]);
    setIsExecuting(true);

    try {
      const result = await executeN8nWorkflow(selectedWorkflow, params);
      
      setExecutions(prev => 
        prev.map(e => e.id === execId ? {
          ...e,
          status: result.execution.status,
          output: result.execution.output,
          error: result.execution.error,
        } : e)
      );

      // Save to history
      saveExecution(result.execution);

      if (result.execution.status === "success") {
        toast.success(`${selectedWorkflow.name} completed`);
      } else {
        toast.error(result.execution.error || "Workflow failed");
      }
    } catch (error) {
      setExecutions(prev => 
        prev.map(e => e.id === execId ? {
          ...e,
          status: "failed",
          error: error instanceof Error ? error.message : "Unknown error",
        } : e)
      );
      toast.error("Failed to execute workflow");
    } finally {
      setIsExecuting(false);
      setSelectedWorkflow(null);
    }
  };

  const config = loadConfig();

  return (
    <>
      <div className="terminal-card">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-terminal-amber" />
            <span className="font-medium text-sm">n8n Workflows</span>
            <span className="text-xs font-mono px-2 py-0.5 bg-muted rounded text-muted-foreground">
              {N8N_WORKFLOWS.length} available
            </span>
          </div>
          
          {/* Connection Status */}
          <div className="flex items-center gap-2">
            <button
              onClick={checkConnection}
              disabled={isCheckingConnection}
              className="p-1.5 rounded hover:bg-muted transition-colors"
              title="Refresh connection"
            >
              <RefreshCw className={cn(
                "w-4 h-4 text-muted-foreground",
                isCheckingConnection && "animate-spin"
              )} />
            </button>
            
            {connectionStatus?.connected ? (
              <span className="flex items-center gap-1 text-xs text-primary">
                <Wifi className="w-3 h-3" />
                Connected
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <WifiOff className="w-3 h-3" />
                {connectionStatus?.error || "Not connected"}
              </span>
            )}
          </div>
        </div>

        {/* n8n URL Display */}
        <div className="px-4 py-2 border-b border-border bg-muted/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-muted-foreground">
              {config.n8n.baseUrl}
            </span>
            <span className="text-xs text-muted-foreground">
              {config.n8n.authType === "apikey" ? "🔑 API Key" : 
               config.n8n.authType === "basic" ? "🔐 Basic Auth" : "🔓 No Auth"}
            </span>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="p-3 border-b border-border flex gap-2 overflow-x-auto">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-3 py-1 rounded text-xs font-medium capitalize transition-colors whitespace-nowrap",
                selectedCategory === cat
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Recent Executions */}
        {executions.length > 0 && (
          <div className="p-3 border-b border-border bg-muted/20">
            <p className="text-xs font-medium text-muted-foreground mb-2">Recent Executions:</p>
            <div className="space-y-1">
              {executions.slice(0, 5).map(exec => (
                <div
                  key={exec.id}
                  className="flex items-center gap-2 px-2 py-1.5 bg-background rounded text-xs"
                >
                  {exec.status === "running" || exec.status === "pending" ? (
                    <Clock className="w-3 h-3 text-terminal-amber animate-pulse" />
                  ) : exec.status === "success" ? (
                    <CheckCircle2 className="w-3 h-3 text-primary" />
                  ) : (
                    <AlertCircle className="w-3 h-3 text-terminal-red" />
                  )}
                  <span className="font-mono flex-1">{exec.name}</span>
                  {exec.error && (
                    <span className="text-terminal-red truncate max-w-32" title={exec.error}>
                      {exec.error}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Workflow List */}
        <div className="p-3 space-y-2 max-h-[400px] overflow-y-auto">
          {filteredWorkflows.map(workflow => (
            <WorkflowCard
              key={workflow.id}
              workflow={workflow}
              onExecute={setSelectedWorkflow}
              isConnected={connectionStatus?.connected ?? false}
            />
          ))}
        </div>
      </div>

      {/* Execute Modal */}
      {selectedWorkflow && (
        <WorkflowExecuteModal
          workflow={selectedWorkflow}
          onClose={() => setSelectedWorkflow(null)}
          onExecute={handleExecute}
          isExecuting={isExecuting}
        />
      )}
    </>
  );
}
