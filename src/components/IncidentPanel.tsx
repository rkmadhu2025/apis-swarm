import { AlertTriangle, CheckCircle, Clock, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Incident {
  id: string;
  title: string;
  severity: "critical" | "warning" | "info";
  status: "open" | "investigating" | "resolved";
  time: string;
}

const DEMO_INCIDENTS: Incident[] = [
  {
    id: "INC-001",
    title: "High CPU usage on api-gateway",
    severity: "warning",
    status: "investigating",
    time: "5m ago",
  },
  {
    id: "INC-002",
    title: "Database connection pool exhausted",
    severity: "critical",
    status: "open",
    time: "12m ago",
  },
  {
    id: "INC-003",
    title: "SSL certificate expiring soon",
    severity: "info",
    status: "resolved",
    time: "1h ago",
  },
];

export function IncidentPanel() {
  const severityIcons = {
    critical: AlertTriangle,
    warning: AlertTriangle,
    info: CheckCircle,
  };

  const severityColors = {
    critical: "text-terminal-red",
    warning: "text-terminal-amber",
    info: "text-primary",
  };

  const statusColors = {
    open: "bg-terminal-red/20 text-terminal-red",
    investigating: "bg-terminal-amber/20 text-terminal-amber",
    resolved: "bg-primary/20 text-primary",
  };

  return (
    <div className="terminal-card">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h3 className="font-medium text-sm">Active Incidents</h3>
        <span className="text-xs font-mono px-2 py-1 bg-terminal-amber/20 text-terminal-amber rounded">
          2 Active
        </span>
      </div>

      <div className="divide-y divide-border">
        {DEMO_INCIDENTS.map((incident) => {
          const Icon = severityIcons[incident.severity];
          return (
            <div
              key={incident.id}
              className="p-4 hover:bg-muted/30 transition-colors cursor-pointer group"
            >
              <div className="flex items-start gap-3">
                <Icon className={cn("w-4 h-4 mt-0.5", severityColors[incident.severity])} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-muted-foreground">
                      {incident.id}
                    </span>
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded capitalize",
                      statusColors[incident.status]
                    )}>
                      {incident.status}
                    </span>
                  </div>
                  <p className="text-sm text-foreground truncate">{incident.title}</p>
                  <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {incident.time}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 border-t border-border">
        <button className="w-full text-sm text-primary hover:text-primary/80 transition-colors">
          View All Incidents →
        </button>
      </div>
    </div>
  );
}
