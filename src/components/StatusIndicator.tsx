import { cn } from "@/lib/utils";

interface StatusIndicatorProps {
  status: "operational" | "warning" | "critical";
  label: string;
  value?: string;
}

export function StatusIndicator({ status, label, value }: StatusIndicatorProps) {
  const statusColors = {
    operational: "bg-primary",
    warning: "bg-terminal-amber",
    critical: "bg-terminal-red",
  };

  return (
    <div className="flex items-center justify-between py-2 px-3 bg-muted/30 rounded-lg">
      <div className="flex items-center gap-2">
        <span className={cn(
          "w-2 h-2 rounded-full animate-pulse",
          statusColors[status]
        )} />
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
      {value && (
        <span className="text-sm font-mono text-foreground">{value}</span>
      )}
    </div>
  );
}
