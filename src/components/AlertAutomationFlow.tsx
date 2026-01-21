import { ArrowDown, ArrowRight, Server, Bell, Workflow, Video, Users, Bot } from "lucide-react";
import { cn } from "@/lib/utils";

interface FlowStepProps {
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  isActive?: boolean;
  color?: "green" | "cyan" | "amber" | "red";
}

function FlowStep({ icon, label, sublabel, isActive, color = "green" }: FlowStepProps) {
  const colorClasses = {
    green: "border-primary/40 bg-primary/10",
    cyan: "border-accent/40 bg-accent/10",
    amber: "border-terminal-amber/40 bg-terminal-amber/10",
    red: "border-terminal-red/40 bg-terminal-red/10",
  };

  const iconColors = {
    green: "text-primary",
    cyan: "text-accent",
    amber: "text-terminal-amber",
    red: "text-terminal-red",
  };

  return (
    <div className={cn(
      "flex flex-col items-center gap-2 p-4 rounded-lg border transition-all",
      colorClasses[color],
      isActive && "animate-glow-pulse"
    )}>
      <div className={cn("w-10 h-10 rounded-lg bg-muted flex items-center justify-center", iconColors[color])}>
        {icon}
      </div>
      <span className="text-sm font-medium text-foreground text-center">{label}</span>
      {sublabel && (
        <span className="text-xs text-muted-foreground text-center">{sublabel}</span>
      )}
    </div>
  );
}

function FlowArrow({ direction = "right" }: { direction?: "right" | "down" }) {
  return (
    <div className="flex items-center justify-center">
      {direction === "right" ? (
        <ArrowRight className="w-5 h-5 text-primary/50" />
      ) : (
        <ArrowDown className="w-5 h-5 text-primary/50" />
      )}
    </div>
  );
}

export function AlertAutomationFlow() {
  return (
    <div className="terminal-card p-6">
      <div className="flex items-center gap-2 mb-6">
        <Workflow className="w-5 h-5 text-primary" />
        <h3 className="font-semibold">Alert → Voice Room Automation</h3>
        <span className="text-xs font-mono px-2 py-1 bg-primary/20 text-primary rounded ml-auto">
          Live Flow
        </span>
      </div>

      {/* Desktop Flow - Horizontal */}
      <div className="hidden md:flex items-center justify-between gap-2">
        <FlowStep
          icon={<Server className="w-5 h-5" />}
          label="Server Alert"
          sublabel="CPU High / Down"
          color="red"
        />
        <FlowArrow />
        <FlowStep
          icon={<Bell className="w-5 h-5" />}
          label="Prometheus"
          sublabel="Monitoring"
          color="amber"
        />
        <FlowArrow />
        <FlowStep
          icon={<Bell className="w-5 h-5" />}
          label="Alertmanager"
          sublabel="Webhook"
          color="amber"
        />
        <FlowArrow />
        <FlowStep
          icon={<Workflow className="w-5 h-5" />}
          label="n8n"
          sublabel="Automation"
          color="cyan"
          isActive
        />
        <FlowArrow />
        <FlowStep
          icon={<Video className="w-5 h-5" />}
          label="LiveKit"
          sublabel="Voice Room"
          color="green"
        />
        <FlowArrow />
        <FlowStep
          icon={<Users className="w-5 h-5" />}
          label="Engineers"
          sublabel="+ AI Bot"
          color="green"
        />
      </div>

      {/* Mobile Flow - Vertical */}
      <div className="md:hidden grid grid-cols-2 gap-3">
        <FlowStep
          icon={<Server className="w-5 h-5" />}
          label="Server Alert"
          sublabel="CPU High"
          color="red"
        />
        <FlowStep
          icon={<Bell className="w-5 h-5" />}
          label="Prometheus"
          sublabel="Monitoring"
          color="amber"
        />
        <FlowStep
          icon={<Workflow className="w-5 h-5" />}
          label="n8n"
          sublabel="Automation"
          color="cyan"
        />
        <FlowStep
          icon={<Video className="w-5 h-5" />}
          label="LiveKit"
          sublabel="Voice Room"
          color="green"
        />
      </div>

      {/* Status */}
      <div className="mt-6 p-4 bg-muted/30 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm text-muted-foreground">Webhook endpoint active</span>
          </div>
          <span className="text-xs font-mono text-primary">POST /webhook/alerts</span>
        </div>
      </div>
    </div>
  );
}
