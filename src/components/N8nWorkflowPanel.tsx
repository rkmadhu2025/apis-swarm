import { useState } from "react";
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
  Bell
} from "lucide-react";
import { N8N_WORKFLOWS, type N8nWorkflow } from "@/lib/n8nWorkflows";
import { cn } from "@/lib/utils";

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

interface WorkflowCardProps {
  workflow: N8nWorkflow;
  onExecute: (workflow: N8nWorkflow) => void;
}

function WorkflowCard({ workflow, onExecute }: WorkflowCardProps) {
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
          {/* Parameters */}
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

          {/* Metadata */}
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
              className="flex items-center gap-1 px-3 py-1 bg-primary text-primary-foreground rounded text-xs font-medium hover:bg-primary/90 transition-colors"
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
  const [executions, setExecutions] = useState<{ id: string; name: string; status: string }[]>([]);

  const categories = ["all", ...new Set(N8N_WORKFLOWS.map(w => w.category))];
  
  const filteredWorkflows = selectedCategory === "all" 
    ? N8N_WORKFLOWS 
    : N8N_WORKFLOWS.filter(w => w.category === selectedCategory);

  const handleExecute = (workflow: N8nWorkflow) => {
    const exec = {
      id: Date.now().toString(),
      name: workflow.name,
      status: "running",
    };
    setExecutions(prev => [exec, ...prev.slice(0, 4)]);
    
    // Simulate completion
    setTimeout(() => {
      setExecutions(prev => 
        prev.map(e => e.id === exec.id ? { ...e, status: "success" } : e)
      );
    }, 2000);
  };

  return (
    <div className="terminal-card">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Workflow className="w-4 h-4 text-terminal-amber" />
          <span className="font-medium text-sm">n8n Workflows</span>
          <span className="text-xs font-mono px-2 py-0.5 bg-muted rounded text-muted-foreground">
            {N8N_WORKFLOWS.length} available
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
          <div className="flex flex-wrap gap-2">
            {executions.map(exec => (
              <div
                key={exec.id}
                className="flex items-center gap-1 px-2 py-1 bg-background rounded text-xs"
              >
                {exec.status === "running" ? (
                  <Clock className="w-3 h-3 text-terminal-amber animate-pulse" />
                ) : exec.status === "success" ? (
                  <CheckCircle2 className="w-3 h-3 text-primary" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-terminal-red" />
                )}
                <span className="font-mono">{exec.name}</span>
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
            onExecute={handleExecute}
          />
        ))}
      </div>
    </div>
  );
}
