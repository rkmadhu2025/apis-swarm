import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface CapabilityCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  tools: string[];
  accentColor?: "green" | "cyan" | "amber";
}

export function CapabilityCard({ 
  icon: Icon, 
  title, 
  description, 
  tools,
  accentColor = "green" 
}: CapabilityCardProps) {
  const accentClasses = {
    green: "border-primary/30 hover:border-primary/60",
    cyan: "border-accent/30 hover:border-accent/60",
    amber: "border-terminal-amber/30 hover:border-terminal-amber/60",
  };

  const iconClasses = {
    green: "text-primary",
    cyan: "text-accent",
    amber: "text-terminal-amber",
  };

  return (
    <div className={cn(
      "terminal-card p-6 transition-all duration-300",
      "hover:bg-card/80 group",
      accentClasses[accentColor]
    )}>
      <div className="flex items-start gap-4">
        <div className={cn(
          "p-3 rounded-lg bg-muted/50",
          "group-hover:bg-muted transition-colors"
        )}>
          <Icon className={cn("w-6 h-6", iconClasses[accentColor])} />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground mb-1">{title}</h3>
          <p className="text-sm text-muted-foreground mb-3">{description}</p>
          
          <div className="flex flex-wrap gap-2">
            {tools.map((tool) => (
              <span 
                key={tool}
                className="px-2 py-1 text-xs font-mono bg-muted rounded text-muted-foreground"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
