import { cn } from "@/lib/utils";

interface ToolBadgeProps {
  name: string;
  status?: "active" | "available" | "offline";
}

export function ToolBadge({ name, status = "available" }: ToolBadgeProps) {
  const statusClasses = {
    active: "bg-primary/20 text-primary border-primary/40",
    available: "bg-muted text-muted-foreground border-border",
    offline: "bg-muted/50 text-muted-foreground/50 border-border/50",
  };

  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded border",
      statusClasses[status]
    )}>
      {status === "active" && (
        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
      )}
      {name}
    </span>
  );
}
