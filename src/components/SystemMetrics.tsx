import { Activity, Server, Database, Wifi } from "lucide-react";
import { StatusIndicator } from "./StatusIndicator";

export function SystemMetrics() {
  return (
    <div className="terminal-card p-4">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="w-4 h-4 text-primary" />
        <h3 className="font-medium text-sm">System Health</h3>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-3 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Server className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">Kubernetes</span>
          </div>
          <p className="text-lg font-mono text-foreground">47/50</p>
          <p className="text-xs text-muted-foreground">Pods Running</p>
        </div>

        <div className="p-3 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Database className="w-4 h-4 text-accent" />
            <span className="text-xs text-muted-foreground">Database</span>
          </div>
          <p className="text-lg font-mono text-foreground">1.2ms</p>
          <p className="text-xs text-muted-foreground">Avg Latency</p>
        </div>
      </div>

      <div className="space-y-2">
        <StatusIndicator status="operational" label="API Gateway" value="99.9%" />
        <StatusIndicator status="operational" label="Auth Service" value="100%" />
        <StatusIndicator status="warning" label="CDN" value="98.5%" />
        <StatusIndicator status="operational" label="Message Queue" value="99.8%" />
      </div>
    </div>
  );
}
