import { cn } from "@/lib/utils";

interface ToolBadgeProps {
  name: string;
  status?: "active" | "available" | "offline";
}

export function ToolBadge({ name, status = "available" }: ToolBadgeProps) {
  const statusClasses = {
    active: "bg-gradient-to-r from-primary/20 to-aurora-2/10 text-primary border-primary/30 hover:border-primary/50 shadow-[0_0_20px_hsl(var(--primary)/0.1)]",
    available: "bg-muted/50 text-muted-foreground border-border/50 hover:border-primary/30 hover:text-foreground",
    offline: "bg-muted/30 text-muted-foreground/50 border-border/30",
  };

  return (
    <span className={cn(
      "inline-flex items-center gap-2 px-4 py-2 text-xs font-mono rounded-xl border transition-all duration-300",
      statusClasses[status]
    )}>
      {status === "active" && (
        <span className="relative w-2 h-2">
          <span className="absolute inset-0 rounded-full bg-primary animate-ping opacity-75" />
          <span className="relative block w-2 h-2 rounded-full bg-primary" />
        </span>
      )}
      {name}
    </span>
  );
}