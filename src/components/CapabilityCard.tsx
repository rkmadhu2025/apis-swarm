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
    green: "hover:border-primary/40 group-hover:shadow-[0_0_40px_hsl(var(--primary)/0.15)]",
    cyan: "hover:border-accent/40 group-hover:shadow-[0_0_40px_hsl(var(--accent)/0.15)]",
    amber: "hover:border-terminal-amber/40 group-hover:shadow-[0_0_40px_hsl(var(--terminal-amber)/0.15)]",
  };

  const iconBgClasses = {
    green: "bg-gradient-to-br from-primary/20 to-primary/5 border-primary/20 group-hover:border-primary/40",
    cyan: "bg-gradient-to-br from-accent/20 to-accent/5 border-accent/20 group-hover:border-accent/40",
    amber: "bg-gradient-to-br from-terminal-amber/20 to-terminal-amber/5 border-terminal-amber/20 group-hover:border-terminal-amber/40",
  };

  const iconClasses = {
    green: "text-primary",
    cyan: "text-accent",
    amber: "text-terminal-amber",
  };

  return (
    <div className={cn(
      "group premium-card p-6 cursor-default",
      accentClasses[accentColor]
    )}>
      <div className="flex items-start gap-5">
        <div className={cn(
          "relative p-4 rounded-2xl border transition-all duration-300",
          iconBgClasses[accentColor]
        )}>
          <Icon className={cn("w-6 h-6 relative z-10", iconClasses[accentColor])} />
          {/* Glow effect on hover */}
          <div className={cn(
            "absolute inset-0 rounded-2xl blur-xl opacity-0 group-hover:opacity-50 transition-opacity duration-500",
            accentColor === "green" ? "bg-primary/30" :
            accentColor === "cyan" ? "bg-accent/30" :
            "bg-terminal-amber/30"
          )} />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-lg text-foreground mb-2 group-hover:text-primary transition-colors duration-300">
            {title}
          </h3>
          <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
            {description}
          </p>
          
          <div className="flex flex-wrap gap-2">
            {tools.map((tool, i) => (
              <span 
                key={tool}
                className={cn(
                  "px-3 py-1.5 text-xs font-mono rounded-lg transition-all duration-300",
                  "bg-muted/50 border border-border/50 text-muted-foreground",
                  "hover:border-primary/30 hover:text-foreground hover:bg-muted"
                )}
                style={{ animationDelay: `${i * 50}ms` }}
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