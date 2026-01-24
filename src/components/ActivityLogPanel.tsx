import { motion, AnimatePresence } from "framer-motion";
import { 
  History, 
  Shield, 
  Workflow, 
  MessageSquare, 
  Mic, 
  Database, 
  Settings,
  AlertTriangle,
  CheckCircle2,
  Info,
  X
} from "lucide-react";
import { useActivityLog, type ActivityType, type ActivityEntry } from "@/lib/activityLog";
import { Button } from "./ui/button";

const TYPE_ICONS: Record<ActivityType, any> = {
  SECURITY: Shield,
  WORKFLOW: Workflow,
  CHAT: MessageSquare,
  VOICE: Mic,
  KNOWLEDGE: Database,
  SYSTEM: Settings,
};

const TYPE_COLORS: Record<ActivityType, string> = {
  SECURITY: "text-red-400",
  WORKFLOW: "text-purple-400",
  CHAT: "text-blue-400",
  VOICE: "text-cyan-400",
  KNOWLEDGE: "text-emerald-400",
  SYSTEM: "text-slate-400",
};

const STATUS_ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertTriangle,
  info: Info,
};

const STATUS_COLORS = {
  success: "text-terminal-success",
  warning: "text-terminal-amber",
  error: "text-red-500",
  info: "text-primary",
};

export function ActivityLogPanel() {
  const { logs, clearLogs } = useActivityLog();

  return (
    <div className="glass-card flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Audit Trail</h3>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={clearLogs}
          className="text-xs text-muted-foreground hover:text-red-400"
        >
          Clear
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <History className="w-8 h-8 text-muted/20 mb-2" />
                <p className="text-xs text-muted-foreground">No recent activity detected.</p>
              </div>
            ) : (
              logs.map((log) => {
                const TypeIcon = TYPE_ICONS[log.type];
                const StatusIcon = STATUS_ICONS[log.status];
                
                return (
                  <motion.div
                    key={log.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-3 rounded-lg bg-background/40 border border-border/50 flex gap-3 group hover:border-primary/30 transition-all"
                  >
                    <div className={`p-2 rounded-lg bg-muted/30 ${TYPE_COLORS[log.type]}`}>
                      <TypeIcon className="w-4 h-4" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-mono text-muted-foreground truncate">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                        <StatusIcon className={`w-3 h-3 ${STATUS_COLORS[log.status]}`} />
                      </div>
                      
                      <p className="text-xs text-foreground font-medium leading-relaxed">
                        {log.message}
                      </p>
                      
                      {log.metadata && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {Object.entries(log.metadata).map(([key, val]) => (
                            <span key={key} className="text-[9px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-mono">
                              {key}: {String(val)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
