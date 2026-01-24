import { loadConfig } from "./selfHostedConfig";
import { testN8nConnection } from "./n8nService";
import { testOllamaConnection } from "./ollamaService";
import { testWhisperConnection } from "./whisperService";
import { testTTSConnection } from "./ttsProviderService";
import { testLiveKitConnection } from "./livekitService";
import { useSecurityAudit } from "./securityAudit";
import { logger } from "./logger";

export interface ClusterStatus {
  service: string;
  url: string;
  status: 'healthy' | 'down' | 'degraded';
  latency?: number;
  error?: string;
  version?: string;
}

export async function checkClusterConnectivity(): Promise<ClusterStatus[]> {
  const config = loadConfig();
  const startTime = Date.now();
  
  const servicesToTest = [
    { name: "n8n Workflows", test: testN8nConnection, url: config.n8n.baseUrl },
    { name: "Ollama LLM", test: testOllamaConnection, url: config.llm.baseUrl },
    { name: "Whisper STT", test: testWhisperConnection, url: config.speech.sttUrl || "" },
    { name: "TTS Provider", test: testTTSConnection, url: config.speech.ttsUrl || "" },
    { name: "LiveKit Voice", test: testLiveKitConnection, url: config.livekit.wsUrl },
  ];

  const results: ClusterStatus[] = [];

  // Run specialized tests
  for (const s of servicesToTest) {
    try {
      const res = await s.test();
      results.push({
        service: s.name,
        url: s.url,
        status: res.connected ? 'healthy' : 'down',
        latency: (res as any).latency,
        error: res.error,
        version: (res as any).version
      });
    } catch (e) {
      results.push({
        service: s.name,
        url: s.url,
        status: 'down',
        error: e instanceof Error ? e.message : 'Unknown error'
      });
    }
  }

  // Ping simple dashboard URLs that don't have APIs yet
  const dashboards = [
    { name: "Grafana", url: config.monitoring.grafanaUrl },
    { name: "Prometheus", url: config.monitoring.prometheusUrl },
    { name: "StackStorm", url: config.stackstorm.apiUrl },
  ];

  for (const d of dashboards) {
    if (!d.url) continue;
    
    const dStartTime = Date.now();
    try {
      const res = await fetch(d.url, { mode: 'no-cors', signal: AbortSignal.timeout(5000) });
      results.push({
        service: d.name,
        url: d.url,
        status: 'healthy', // no-cors might not give true status but verifies reachability
        latency: Date.now() - dStartTime
      });
    } catch (e) {
      results.push({
        service: d.name,
        url: d.url,
        status: 'down',
        error: "Unreachable (Timeout or Network Error)"
      });
    }
  }

  return results;
}

export function useClusterAudit() {
  const { auditAccess } = useSecurityAudit();

  const runAndAuditCluster = async () => {
    logger.info("Starting production cluster connectivity audit...");
    const results = await checkClusterConnectivity();
    
    const downServices = results.filter(r => r.status === 'down');
    
    if (downServices.length > 0) {
      auditAccess("ProductionCluster", `Audit failed: ${downServices.map(s => s.service).join(", ")} are unreachable`, "error");
    } else {
      auditAccess("ProductionCluster", "Full connectivity audit successful. All legacy and production apps are online.", "success");
    }

    return results;
  };

  return { runAndAuditCluster };
}
