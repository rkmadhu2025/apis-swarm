import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Server,
  MessageSquare,
  Mic,
  Volume2,
  Workflow,
  Zap
} from "lucide-react";
import { testWhisperConnection } from "@/lib/whisperService";
import { testTTSConnection } from "@/lib/ttsProviderService";
import { useClusterAudit, type ClusterStatus } from "@/lib/clusterConnectivity";

interface ServiceStatus {
  name: string;
  status: "healthy" | "degraded" | "down" | "checking";
  latency?: number;
  error?: string;
  icon: any;
  color: string;
}

export function HealthDashboard() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const { runAndAuditCluster } = useClusterAudit();

  const getSvcIcon = (name: string) => {
    if (name.includes("Whisper")) return Mic;
    if (name.includes("TTS")) return Volume2;
    if (name.includes("Ollama")) return MessageSquare;
    if (name.includes("n8n")) return Workflow;
    if (name.includes("StackStorm")) return Zap;
    if (name.includes("Grafana")) return Activity;
    if (name.includes("Prometheus")) return Activity;
    return Server;
  };

  const getSvcColor = (name: string) => {
    if (name.includes("Whisper")) return "cyan";
    if (name.includes("TTS")) return "green";
    if (name.includes("Ollama")) return "amber";
    if (name.includes("n8n")) return "purple";
    if (name.includes("StackStorm")) return "orange";
    return "primary";
  };

  const checkHealth = async () => {
    const results = await runAndAuditCluster();
    const mapped: ServiceStatus[] = results.map(r => ({
      name: r.service,
      status: r.status,
      latency: r.latency,
      error: r.error,
      icon: getSvcIcon(r.service),
      color: getSvcColor(r.service),
    }));
    setServices(mapped);
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: ServiceStatus["status"]) => {
    switch (status) {
      case "healthy":
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case "degraded":
        return <Clock className="w-5 h-5 text-amber-500" />;
      case "down":
        return <XCircle className="w-5 h-5 text-red-500" />;
      case "checking":
        return <div className="w-5 h-5 rounded-full border-2 border-muted-foreground border-t-transparent animate-spin" />;
    }
  };

  const getStatusColor = (status: ServiceStatus["status"]) => {
    switch (status) {
      case "healthy":
        return "border-emerald-500/20 bg-emerald-500/5";
      case "degraded":
        return "border-amber-500/20 bg-amber-500/5";
      case "down":
        return "border-red-500/20 bg-red-500/5";
      case "checking":
        return "border-muted/20 bg-muted/5";
    }
  };

  const healthyCount = services.filter(s => s.status === "healthy").length;
  const overallHealth = (healthyCount / services.length) * 100;

  return (
    <div className="glass-card p-6 rounded-2xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-aurora-1/20 to-aurora-2/20">
            <Server className="w-5 h-5 text-aurora-1" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">System Health</h3>
            <p className="text-sm text-muted-foreground">
              {healthyCount}/{services.length} services operational
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="text-right">
            <div className="text-2xl font-bold text-foreground">{Math.round(overallHealth)}%</div>
            <div className="text-xs text-muted-foreground">Uptime</div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((service, index) => {
          const Icon = service.icon;
          return (
            <motion.div
              key={service.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-4 rounded-xl border ${getStatusColor(service.status)} transition-all hover:scale-105`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium text-sm text-foreground">{service.name}</span>
                </div>
                {getStatusIcon(service.status)}
              </div>
              
              {service.latency && (
                <div className="text-xs text-muted-foreground">
                  Latency: {service.latency}ms
                </div>
              )}
              
              {service.error && (
                <div className="text-xs text-red-400 mt-1">
                  {service.error}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
