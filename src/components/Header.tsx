import { Terminal, Settings, Bell, Cpu } from "lucide-react";

export function Header() {
  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-lg sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 terminal-glow">
            <Terminal className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold text-foreground flex items-center gap-2">
              LinkedEye-FinSpot
              <span className="text-xs font-mono px-2 py-0.5 bg-primary/20 text-primary rounded">
                v2.0
              </span>
            </h1>
            <p className="text-xs text-muted-foreground">DevOps AI Assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-muted/50 rounded-lg">
            <Cpu className="w-4 h-4 text-primary" />
            <span className="text-xs font-mono text-muted-foreground">42 Agents Active</span>
          </div>
          
          <button className="p-2 hover:bg-muted rounded-lg transition-colors relative">
            <Bell className="w-5 h-5 text-muted-foreground" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
          </button>
          
          <button className="p-2 hover:bg-muted rounded-lg transition-colors">
            <Settings className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
      </div>
    </header>
  );
}
