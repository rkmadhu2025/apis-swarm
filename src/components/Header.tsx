import { Terminal, Settings, Bell, Cpu, Sparkles } from "lucide-react";

export function Header() {
  return (
    <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-6 h-20 flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center gap-4">
          <div className="relative group">
            <div className="absolute inset-0 rounded-2xl bg-gradient-aurora opacity-50 blur-xl group-hover:opacity-80 transition-opacity" />
            <div className="relative p-3 rounded-2xl bg-gradient-to-br from-primary/20 to-aurora-2/20 border border-primary/30 group-hover:border-primary/50 transition-all duration-300">
              <Terminal className="w-6 h-6 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="font-semibold text-lg text-foreground flex items-center gap-3">
              <span className="gradient-text-static">NexusOps<span className="text-primary">.</span>AI</span>
              <span className="text-[10px] font-mono px-2.5 py-1 bg-gradient-to-r from-primary/20 to-aurora-2/20 text-primary rounded-full border border-primary/20">
                v2.0
              </span>
            </h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-aurora-2" />
              AI-Powered DevOps Platform
            </p>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Agent Status */}
          <div className="hidden md:flex items-center gap-3 px-4 py-2 glass-card">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Cpu className="w-4 h-4 text-primary" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-terminal-success rounded-full animate-pulse" />
              </div>
              <span className="text-xs font-mono text-muted-foreground">
                <span className="text-primary font-medium">42</span> Agents Active
              </span>
            </div>
            <div className="w-px h-4 bg-border" />
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-terminal-success" />
              <span className="text-xs text-muted-foreground">All Systems Nominal</span>
            </div>
          </div>
          
          {/* Notifications */}
          <button 
            className="relative p-2.5 glass-card hover:border-primary/30 transition-all duration-300 group"
            aria-label="View notifications"
            title="View notifications"
          >
            <Bell className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-gradient-to-r from-primary to-aurora-2 rounded-full" aria-hidden="true">
              <span className="absolute inset-0 bg-primary rounded-full animate-ping opacity-75" />
            </span>
          </button>
          
          {/* Settings */}
          <button 
            className="p-2.5 glass-card hover:border-primary/30 transition-all duration-300 group"
            aria-label="Application settings"
            title="Application settings"
          >
            <Settings className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors group-hover:rotate-90 duration-500" />
          </button>
        </div>
      </div>
    </header>
  );
}