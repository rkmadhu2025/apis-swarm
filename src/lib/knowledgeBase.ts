// LinkedEye ITSM Knowledge Base for RAG
// Extracted from LinkedEye_ITSM_Enterprise_Documentation

export interface KnowledgeChunk {
  id: string;
  category: string;
  title: string;
  content: string;
  keywords: string[];
  promql?: string;
}

export const LINKEDEYE_KNOWLEDGE_BASE: KnowledgeChunk[] = [
  // Architecture
  {
    id: "arch-001",
    category: "Architecture",
    title: "LinkedEye Platform Components",
    content: `LinkedEye ITSM is an enterprise-grade IT Service Management platform designed for comprehensive infrastructure monitoring and alerting. Built on Prometheus ecosystem.
    
Components:
- Prometheus Server (Port 9090): Central time-series database and alerting engine
- Alertmanager (Port 9093): Alert routing, grouping, and notification management
- Grafana (Port 3000): Visualization dashboards and reporting
- Windows Exporter (Port 9182): Metric collection for Windows servers
- Node Exporter (Port 9100): Metric collection for Linux servers
- Neo4j (Port 7474): Topology database for relationship mapping
- HashiCorp Vault: Secrets management for credentials`,
    keywords: ["architecture", "components", "prometheus", "alertmanager", "grafana", "neo4j", "vault"],
  },
  
  // Windows Monitoring
  {
    id: "win-001",
    category: "Windows Monitoring",
    title: "Disk Usage Alert Configuration",
    content: `Disk usage monitoring calculates percentage of used disk space by comparing free bytes against total bytes.

PromQL Expression:
100 - (windows_logical_disk_free_bytes{instance="__TARGET__"} / windows_logical_disk_size_bytes{instance="__TARGET__"}) * 100

Default Thresholds:
- Critical (__DC__): 90%
- Warning (__DW__): 80%

Excludes HarddiskVolume, System Recovery, and other system partitions.`,
    keywords: ["disk", "storage", "windows", "alert", "threshold"],
    promql: `100 - (windows_logical_disk_free_bytes / windows_logical_disk_size_bytes) * 100`,
  },
  {
    id: "win-002",
    category: "Windows Monitoring",
    title: "CPU Usage Alert Configuration",
    content: `CPU monitoring uses Processor Time metric to measure overall CPU utilization.

PromQL Expression:
100 - (avg by (instance) (rate(windows_cpu_time_total{instance="__TARGET__",mode="idle"}[5m])) * 100)

Default Thresholds:
- Critical (__CC__): 90%
- Warning (__CW__): 80%

Sustained high CPU can indicate resource contention or runaway processes.`,
    keywords: ["cpu", "processor", "windows", "alert", "performance"],
    promql: `100 - (avg by (instance) (rate(windows_cpu_time_total{mode="idle"}[5m])) * 100)`,
  },
  {
    id: "win-003",
    category: "Windows Monitoring",
    title: "Memory Usage Alert Configuration",
    content: `Memory monitoring calculates the percentage of physical memory in use.

PromQL Expression:
100 - (windows_os_physical_memory_free_bytes{instance="__TARGET__"} / windows_cs_physical_memory_bytes{instance="__TARGET__"}) * 100

Default Thresholds:
- Critical (__MC__): 90%
- Warning (__MW__): 80%

High memory usage may trigger disk paging and degrade performance.`,
    keywords: ["memory", "ram", "windows", "alert", "performance"],
    promql: `100 - (windows_os_physical_memory_free_bytes / windows_cs_physical_memory_bytes) * 100`,
  },
  {
    id: "win-004",
    category: "Windows Monitoring",
    title: "System Uptime Monitoring",
    content: `Uptime monitoring tracks how long the system has been running since last reboot.

PromQL Expression:
(time() - windows_system_system_up_time{instance="__TARGET__"}) / 86400

Default Thresholds:
- Critical (__UC__): 90 days - Security patches may be pending
- Warning (__UW__): 60 days - Consider scheduled maintenance

Excessive uptime may indicate missed security patches or pending updates.`,
    keywords: ["uptime", "reboot", "windows", "maintenance", "security"],
    promql: `(time() - windows_system_system_up_time) / 86400`,
  },
  {
    id: "win-005",
    category: "Windows Monitoring",
    title: "Login Failure Detection",
    content: `Login monitoring detects authentication failures that may indicate brute force attempts.

PromQL Expression:
windows_security_event_log{instance="__TARGET__",event_id="4625"} - windows_security_event_log offset 5m

Default Thresholds:
- Critical (__LGC__): 5 failed attempts
- Warning (__LGW__): 3 failed attempts

Event ID 4625 indicates failed login attempts. Multiple failures warrant investigation.`,
    keywords: ["login", "security", "authentication", "brute force", "windows"],
    promql: `increase(windows_security_event_log{event_id="4625"}[5m])`,
  },
  
  // Network Monitoring
  {
    id: "net-001",
    category: "Network Monitoring",
    title: "Network Interface Errors",
    content: `Network error monitoring tracks interface-level errors and dropped packets.

PromQL Expression:
rate(windows_net_packets_received_errors_total{instance="__TARGET__"}[5m]) + 
rate(windows_net_packets_outbound_errors_total{instance="__TARGET__"}[5m])

High error rates may indicate:
- Hardware failures
- Cable issues
- Driver problems
- Network congestion`,
    keywords: ["network", "interface", "errors", "packets", "windows"],
    promql: `rate(windows_net_packets_received_errors_total[5m]) + rate(windows_net_packets_outbound_errors_total[5m])`,
  },
  
  // Template Variables
  {
    id: "tpl-001",
    category: "Configuration",
    title: "Template Variable Reference",
    content: `LinkedEye uses placeholder variables for rapid deployment:

| Variable | Description | Default |
|----------|-------------|---------|
| __TARGET__ | Target instance IP:Port | - |
| __DC__ | Disk Critical threshold | 90% |
| __DW__ | Disk Warning threshold | 80% |
| __CC__ | CPU Critical threshold | 90% |
| __CW__ | CPU Warning threshold | 80% |
| __MC__ | Memory Critical threshold | 90% |
| __MW__ | Memory Warning threshold | 80% |
| __UC__ | Uptime Critical (days) | 90 |
| __UW__ | Uptime Warning (days) | 60 |
| __LGC__ | Login Critical (count) | 5 |
| __LGW__ | Login Warning (count) | 3 |`,
    keywords: ["template", "variables", "configuration", "thresholds"],
  },
  
  // Troubleshooting
  {
    id: "ops-001",
    category: "Operations",
    title: "Common Troubleshooting Steps",
    content: `Troubleshooting Guide:

1. No Metrics from Target:
   - Verify Windows Exporter is running: Get-Service windows_exporter
   - Check firewall rules for port 9182
   - Test connectivity: curl http://<target>:9182/metrics

2. Missing Alerts:
   - Verify Prometheus is scraping target
   - Check Alertmanager configuration
   - Verify notification receivers are configured

3. Dashboard Not Loading:
   - Check Grafana datasource configuration
   - Verify Prometheus URL is accessible
   - Check browser console for errors

4. High Memory Usage on Prometheus:
   - Reduce retention period
   - Implement recording rules for expensive queries
   - Consider remote storage backends`,
    keywords: ["troubleshooting", "debug", "errors", "operations"],
  },
  
  // Best Practices
  {
    id: "bp-001",
    category: "Best Practices",
    title: "Monitoring Best Practices",
    content: `Best Practices for LinkedEye ITSM:

1. Alerting:
   - Use appropriate severity levels (Critical for immediate action, Warning for investigation)
   - Implement alert grouping to reduce noise
   - Configure escalation policies

2. Performance:
   - Use recording rules for frequently-used queries
   - Implement appropriate scrape intervals (15-60s typical)
   - Archive old metrics to long-term storage

3. Security:
   - Use HashiCorp Vault for secrets management
   - Implement TLS for all exporter connections
   - Regular audit of access permissions

4. Capacity Planning:
   - Monitor Prometheus storage growth
   - Plan for 15% headroom on all resources
   - Review and prune unused metrics`,
    keywords: ["best practices", "alerting", "performance", "security"],
  },
  
  // Kubernetes Integration
  {
    id: "k8s-001",
    category: "Kubernetes",
    title: "Kubernetes Monitoring Commands",
    content: `Common kubectl commands for DevOps:

# Check pod status
kubectl get pods -n <namespace> -o wide

# Describe pod for troubleshooting
kubectl describe pod <pod-name> -n <namespace>

# View pod logs
kubectl logs <pod-name> -n <namespace> --tail=100 -f

# Check resource usage
kubectl top pods -n <namespace>
kubectl top nodes

# Scale deployment
kubectl scale deployment <name> --replicas=3 -n <namespace>

# Rolling restart
kubectl rollout restart deployment <name> -n <namespace>

# Check events
kubectl get events -n <namespace> --sort-by='.lastTimestamp'`,
    keywords: ["kubernetes", "kubectl", "pods", "deployment", "logs"],
  },
  
  // Docker Commands
  {
    id: "docker-001",
    category: "Docker",
    title: "Docker Container Management",
    content: `Common Docker commands:

# List running containers
docker ps

# View container logs
docker logs <container-id> --tail=100 -f

# Execute command in container
docker exec -it <container-id> /bin/sh

# Container resource stats
docker stats

# Restart container
docker restart <container-id>

# Build and push image
docker build -t <registry>/<image>:<tag> .
docker push <registry>/<image>:<tag>

# Docker Compose
docker-compose up -d
docker-compose logs -f
docker-compose restart <service>`,
    keywords: ["docker", "container", "logs", "compose", "image"],
  },
];

// Simple RAG search function
export function searchKnowledgeBase(query: string): KnowledgeChunk[] {
  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/).filter(w => w.length > 2);
  
  const scored = LINKEDEYE_KNOWLEDGE_BASE.map(chunk => {
    let score = 0;
    
    // Title match (highest weight)
    if (chunk.title.toLowerCase().includes(queryLower)) {
      score += 10;
    }
    
    // Keyword matches
    for (const keyword of chunk.keywords) {
      if (queryLower.includes(keyword)) {
        score += 5;
      }
      for (const word of queryWords) {
        if (keyword.includes(word)) {
          score += 2;
        }
      }
    }
    
    // Content matches
    for (const word of queryWords) {
      if (chunk.content.toLowerCase().includes(word)) {
        score += 1;
      }
    }
    
    return { chunk, score };
  });
  
  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(s => s.chunk);
}

// Get context for LLM
export function getRAGContext(query: string): string {
  const chunks = searchKnowledgeBase(query);
  if (chunks.length === 0) {
    return "No specific documentation found. Please provide general DevOps assistance.";
  }
  
  return chunks.map(c => 
    `### ${c.title} (${c.category})\n${c.content}`
  ).join("\n\n---\n\n");
}
