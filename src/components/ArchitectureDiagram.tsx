import { 
  Users, 
  Layout, 
  Shield, 
  Server, 
  Video, 
  Database, 
  Bot, 
  Activity,
  Bell,
  Workflow,
  ArrowDown
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ArchLayerProps {
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  items?: string[];
  color?: "green" | "cyan" | "amber" | "muted";
}

function ArchLayer({ icon, label, sublabel, items, color = "muted" }: ArchLayerProps) {
  const borderColors = {
    green: "border-primary/40",
    cyan: "border-accent/40",
    amber: "border-terminal-amber/40",
    muted: "border-border",
  };

  const iconColors = {
    green: "text-primary",
    cyan: "text-accent",
    amber: "text-terminal-amber",
    muted: "text-muted-foreground",
  };

  return (
    <div className={cn(
      "p-4 rounded-lg border bg-card/50 backdrop-blur-sm",
      borderColors[color]
    )}>
      <div className="flex items-center gap-3 mb-2">
        <div className={cn("w-8 h-8 rounded flex items-center justify-center bg-muted/50", iconColors[color])}>
          {icon}
        </div>
        <div>
          <span className="font-medium text-sm text-foreground">{label}</span>
          {sublabel && (
            <p className="text-xs text-muted-foreground">{sublabel}</p>
          )}
        </div>
      </div>
      {items && items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {items.map((item) => (
            <span key={item} className="text-xs font-mono px-2 py-0.5 bg-muted rounded text-muted-foreground">
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ConnectorArrow() {
  return (
    <div className="flex justify-center py-1">
      <ArrowDown className="w-4 h-4 text-border" />
    </div>
  );
}

export function ArchitectureDiagram() {
  return (
    <div className="terminal-card p-6">
      <div className="flex items-center gap-2 mb-6">
        <Server className="w-5 h-5 text-accent" />
        <h3 className="font-semibold">System Architecture</h3>
        <span className="text-xs font-mono px-2 py-1 bg-accent/20 text-accent rounded ml-auto">
          SaaS Platform
        </span>
      </div>

      <div className="space-y-2">
        {/* Users Layer */}
        <ArchLayer
          icon={<Users className="w-4 h-4" />}
          label="Users"
          sublabel="Web / Mobile App"
          color="cyan"
        />
        
        <ConnectorArrow />

        {/* UI Layer */}
        <ArchLayer
          icon={<Layout className="w-4 h-4" />}
          label="UI Layer"
          sublabel="React Dashboard"
          items={["Voice Chat", "Incidents", "Monitoring"]}
          color="cyan"
        />

        <ConnectorArrow />

        {/* Auth Layer */}
        <ArchLayer
          icon={<Shield className="w-4 h-4" />}
          label="Authentication"
          sublabel="Identity & Access"
          items={["JWT", "OAuth2", "RBAC"]}
          color="amber"
        />

        <ConnectorArrow />

        {/* Backend Layer */}
        <ArchLayer
          icon={<Server className="w-4 h-4" />}
          label="SaaS Backend"
          sublabel="Core Services"
          items={["Billing", "Organizations", "API Gateway"]}
          color="green"
        />

        <ConnectorArrow />

        {/* Real-time Layer */}
        <div className="grid grid-cols-2 gap-3">
          <ArchLayer
            icon={<Video className="w-4 h-4" />}
            label="LiveKit"
            sublabel="Real-time Voice/Video"
            color="green"
          />
          <ArchLayer
            icon={<Bot className="w-4 h-4" />}
            label="AI Service"
            sublabel="Whisper + LLM"
            color="green"
          />
        </div>

        <ConnectorArrow />

        {/* Data Layer */}
        <div className="grid grid-cols-2 gap-3">
          <ArchLayer
            icon={<Database className="w-4 h-4" />}
            label="Redis"
            sublabel="Room State"
            color="muted"
          />
          <ArchLayer
            icon={<Activity className="w-4 h-4" />}
            label="Prometheus"
            sublabel="Metrics"
            color="muted"
          />
        </div>

        <ConnectorArrow />

        {/* Automation Layer */}
        <div className="p-4 rounded-lg border border-primary/30 bg-primary/5">
          <div className="flex items-center gap-2 mb-2">
            <Workflow className="w-4 h-4 text-primary" />
            <span className="font-medium text-sm text-primary">Alert Automation</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Bell className="w-3 h-3" />
            <span>Alertmanager → n8n → LiveKit Rooms</span>
          </div>
        </div>
      </div>
    </div>
  );
}
