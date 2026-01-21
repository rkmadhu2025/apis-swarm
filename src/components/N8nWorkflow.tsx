import { Webhook, ArrowRight, MessageSquare, Send, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface WorkflowStep {
  id: string;
  type: "webhook" | "set" | "http" | "send";
  label: string;
  sublabel: string;
  status: "completed" | "active" | "pending";
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  { id: "1", type: "webhook", label: "Webhook", sublabel: "Receive Alert", status: "completed" },
  { id: "2", type: "set", label: "Set Room Name", sublabel: "inc-{{alertname}}", status: "completed" },
  { id: "3", type: "http", label: "HTTP Request", sublabel: "LiveKit API", status: "active" },
  { id: "4", type: "send", label: "Send Notification", sublabel: "Slack + Email", status: "pending" },
];

const stepIcons = {
  webhook: Webhook,
  set: MessageSquare,
  http: ArrowRight,
  send: Send,
};

const statusColors = {
  completed: "bg-primary/20 border-primary/40 text-primary",
  active: "bg-terminal-amber/20 border-terminal-amber/40 text-terminal-amber animate-pulse",
  pending: "bg-muted border-border text-muted-foreground",
};

export function N8nWorkflow() {
  return (
    <div className="terminal-card p-6">
      <div className="flex items-center gap-2 mb-6">
        <div className="p-2 rounded bg-[#FF6D5A]/20">
          <svg className="w-4 h-4 text-[#FF6D5A]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
          </svg>
        </div>
        <h3 className="font-semibold">n8n Workflow</h3>
        <span className="text-xs font-mono px-2 py-1 bg-terminal-amber/20 text-terminal-amber rounded ml-auto">
          Running
        </span>
      </div>

      {/* Workflow Steps */}
      <div className="space-y-3">
        {WORKFLOW_STEPS.map((step, index) => {
          const Icon = stepIcons[step.type];
          return (
            <div key={step.id} className="flex items-center gap-3">
              {/* Step Number */}
              <div className={cn(
                "w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0",
                statusColors[step.status]
              )}>
                {step.status === "completed" ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
              </div>

              {/* Step Content */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{step.label}</p>
                <p className="text-xs text-muted-foreground font-mono">{step.sublabel}</p>
              </div>

              {/* Status Badge */}
              <span className={cn(
                "text-xs px-2 py-1 rounded capitalize",
                step.status === "completed" && "bg-primary/10 text-primary",
                step.status === "active" && "bg-terminal-amber/10 text-terminal-amber",
                step.status === "pending" && "bg-muted text-muted-foreground"
              )}>
                {step.status}
              </span>
            </div>
          );
        })}
      </div>

      {/* Execution Info */}
      <div className="mt-6 pt-4 border-t border-border">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-lg font-mono text-foreground">247</p>
            <p className="text-xs text-muted-foreground">Executions</p>
          </div>
          <div>
            <p className="text-lg font-mono text-primary">98.7%</p>
            <p className="text-xs text-muted-foreground">Success Rate</p>
          </div>
          <div>
            <p className="text-lg font-mono text-foreground">1.2s</p>
            <p className="text-xs text-muted-foreground">Avg Time</p>
          </div>
        </div>
      </div>
    </div>
  );
}
