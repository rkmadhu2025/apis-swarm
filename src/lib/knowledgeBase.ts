// LinkedEye ITSM + Kubernetes + DevOps Knowledge Base for RAG
// Comprehensive documentation for voice agent

export interface KnowledgeChunk {
  id: string;
  category: string;
  title: string;
  content: string;
  keywords: string[];
  promql?: string;
  commands?: string[];
}

export const LINKEDEYE_KNOWLEDGE_BASE: KnowledgeChunk[] = [
  // =====================
  // ARCHITECTURE
  // =====================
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
  
  // =====================
  // WINDOWS MONITORING
  // =====================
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
  
  // =====================
  // NETWORK MONITORING
  // =====================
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
  
  // =====================
  // KUBERNETES
  // =====================
  {
    id: "k8s-001",
    category: "Kubernetes",
    title: "Kubernetes Pod Management",
    content: `Common kubectl commands for pod management:

# List all pods in a namespace
kubectl get pods -n <namespace> -o wide

# Get pod details
kubectl describe pod <pod-name> -n <namespace>

# View pod logs
kubectl logs <pod-name> -n <namespace> --tail=100 -f

# Execute command in pod
kubectl exec -it <pod-name> -n <namespace> -- /bin/sh

# Delete pod (will be recreated by deployment)
kubectl delete pod <pod-name> -n <namespace>

# Get pod resource usage
kubectl top pods -n <namespace>`,
    keywords: ["kubernetes", "kubectl", "pods", "logs", "exec"],
    commands: ["kubectl get pods", "kubectl describe pod", "kubectl logs", "kubectl exec", "kubectl delete pod"],
  },
  {
    id: "k8s-002",
    category: "Kubernetes",
    title: "Kubernetes Deployment Operations",
    content: `Deployment management commands:

# List deployments
kubectl get deployments -n <namespace>

# Scale deployment
kubectl scale deployment <name> --replicas=3 -n <namespace>

# Rolling restart (zero-downtime)
kubectl rollout restart deployment <name> -n <namespace>

# Check rollout status
kubectl rollout status deployment <name> -n <namespace>

# View rollout history
kubectl rollout history deployment <name> -n <namespace>

# Rollback to previous version
kubectl rollout undo deployment <name> -n <namespace>

# Rollback to specific revision
kubectl rollout undo deployment <name> --to-revision=2 -n <namespace>`,
    keywords: ["kubernetes", "deployment", "scale", "rollout", "rollback"],
    commands: ["kubectl scale", "kubectl rollout restart", "kubectl rollout status", "kubectl rollout undo"],
  },
  {
    id: "k8s-003",
    category: "Kubernetes",
    title: "Kubernetes Services and Networking",
    content: `Service and networking commands:

# List services
kubectl get svc -n <namespace>

# Describe service
kubectl describe svc <service-name> -n <namespace>

# Port forward to local machine
kubectl port-forward svc/<service-name> 8080:80 -n <namespace>

# Get endpoints
kubectl get endpoints -n <namespace>

# List ingress resources
kubectl get ingress -n <namespace>

# View network policies
kubectl get networkpolicies -n <namespace>`,
    keywords: ["kubernetes", "service", "networking", "ingress", "port-forward"],
    commands: ["kubectl get svc", "kubectl port-forward", "kubectl get ingress"],
  },
  {
    id: "k8s-004",
    category: "Kubernetes",
    title: "Kubernetes ConfigMaps and Secrets",
    content: `ConfigMap and Secret management:

# List configmaps
kubectl get configmaps -n <namespace>

# View configmap data
kubectl get configmap <name> -n <namespace> -o yaml

# Create configmap from file
kubectl create configmap <name> --from-file=<path> -n <namespace>

# List secrets
kubectl get secrets -n <namespace>

# View secret (base64 decoded)
kubectl get secret <name> -n <namespace> -o jsonpath='{.data.<key>}' | base64 -d

# Create secret
kubectl create secret generic <name> --from-literal=key=value -n <namespace>`,
    keywords: ["kubernetes", "configmap", "secrets", "configuration"],
    commands: ["kubectl get configmaps", "kubectl get secrets", "kubectl create configmap", "kubectl create secret"],
  },
  {
    id: "k8s-005",
    category: "Kubernetes",
    title: "Kubernetes Troubleshooting",
    content: `Troubleshooting commands and techniques:

# Check events (sorted by time)
kubectl get events -n <namespace> --sort-by='.lastTimestamp'

# Get all resources in namespace
kubectl get all -n <namespace>

# Check node status
kubectl get nodes -o wide
kubectl describe node <node-name>

# Check resource quotas
kubectl get resourcequota -n <namespace>

# Debug with ephemeral container
kubectl debug <pod-name> -n <namespace> -it --image=busybox

# Check pod scheduling issues
kubectl describe pod <pod-name> | grep -A 10 Events

Common Issues:
- ImagePullBackOff: Check image name, registry credentials
- CrashLoopBackOff: Check logs, resource limits
- Pending: Check node resources, taints/tolerations
- OOMKilled: Increase memory limits`,
    keywords: ["kubernetes", "troubleshooting", "debug", "events", "crashloop"],
    commands: ["kubectl get events", "kubectl get nodes", "kubectl debug"],
  },
  {
    id: "k8s-006",
    category: "Kubernetes",
    title: "Kubernetes Resource Monitoring",
    content: `Resource monitoring with kubectl and metrics-server:

# Node resource usage
kubectl top nodes

# Pod resource usage
kubectl top pods -n <namespace>

# Container-level metrics
kubectl top pods -n <namespace> --containers

# Resource requests and limits
kubectl get pods -n <namespace> -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.containers[*].resources}{"\n"}{end}'

# HPA (Horizontal Pod Autoscaler) status
kubectl get hpa -n <namespace>
kubectl describe hpa <name> -n <namespace>

PromQL for Kubernetes:
- CPU: sum(rate(container_cpu_usage_seconds_total{namespace="<ns>"}[5m])) by (pod)
- Memory: sum(container_memory_usage_bytes{namespace="<ns>"}) by (pod)`,
    keywords: ["kubernetes", "metrics", "monitoring", "hpa", "resources"],
    promql: `sum(rate(container_cpu_usage_seconds_total[5m])) by (pod)`,
  },
  
  // =====================
  // DOCKER
  // =====================
  {
    id: "docker-001",
    category: "Docker",
    title: "Docker Container Management",
    content: `Essential Docker commands:

# List containers
docker ps                    # Running containers
docker ps -a                 # All containers

# Container lifecycle
docker start <container>
docker stop <container>
docker restart <container>
docker rm <container>

# View logs
docker logs <container> --tail=100 -f

# Execute command
docker exec -it <container> /bin/sh

# Inspect container
docker inspect <container>

# Resource usage
docker stats

# Container processes
docker top <container>`,
    keywords: ["docker", "container", "logs", "exec", "stats"],
    commands: ["docker ps", "docker logs", "docker exec", "docker stats"],
  },
  {
    id: "docker-002",
    category: "Docker",
    title: "Docker Images and Registry",
    content: `Docker image management:

# List images
docker images

# Pull image
docker pull <registry>/<image>:<tag>

# Build image
docker build -t <name>:<tag> .
docker build -t <name>:<tag> -f Dockerfile.prod .

# Push to registry
docker push <registry>/<image>:<tag>

# Remove image
docker rmi <image>

# Prune unused images
docker image prune -a

# Save/load images
docker save <image> > image.tar
docker load < image.tar`,
    keywords: ["docker", "images", "build", "push", "registry"],
    commands: ["docker build", "docker push", "docker pull", "docker images"],
  },
  {
    id: "docker-003",
    category: "Docker",
    title: "Docker Compose Operations",
    content: `Docker Compose commands:

# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f <service>

# Restart service
docker-compose restart <service>

# Scale service
docker-compose up -d --scale <service>=3

# Rebuild and restart
docker-compose up -d --build

# Execute command in service
docker-compose exec <service> /bin/sh

# View service status
docker-compose ps`,
    keywords: ["docker", "compose", "services", "scale"],
    commands: ["docker-compose up", "docker-compose down", "docker-compose logs"],
  },
  
  // =====================
  // PROMETHEUS
  // =====================
  {
    id: "prom-001",
    category: "Prometheus",
    title: "Prometheus Query Basics",
    content: `PromQL fundamentals:

# Instant vector (current value)
up{job="node"}

# Range vector (over time)
http_requests_total[5m]

# Rate of change
rate(http_requests_total[5m])

# Aggregation
sum(rate(http_requests_total[5m])) by (job)
avg(node_cpu_seconds_total{mode="idle"}) by (instance)

# Comparison operators
node_memory_MemFree_bytes < 1000000000

# Arithmetic
(node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes) / node_memory_MemTotal_bytes * 100`,
    keywords: ["prometheus", "promql", "query", "metrics", "rate"],
    promql: `rate(http_requests_total[5m])`,
  },
  {
    id: "prom-002",
    category: "Prometheus",
    title: "Common Prometheus Queries",
    content: `Useful PromQL queries:

# CPU Usage %
100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)

# Memory Usage %
(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100

# Disk Usage %
(1 - (node_filesystem_avail_bytes / node_filesystem_size_bytes)) * 100

# Network I/O
rate(node_network_receive_bytes_total[5m])
rate(node_network_transmit_bytes_total[5m])

# HTTP Request Rate
sum(rate(http_requests_total[5m])) by (status_code)

# Error Rate
sum(rate(http_requests_total{status_code=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))`,
    keywords: ["prometheus", "queries", "cpu", "memory", "network"],
  },
  
  // =====================
  // GRAFANA
  // =====================
  {
    id: "grafana-001",
    category: "Grafana",
    title: "Grafana Dashboard Operations",
    content: `Grafana API operations:

# List dashboards
GET /api/search

# Get dashboard by UID
GET /api/dashboards/uid/<uid>

# Create/update dashboard
POST /api/dashboards/db
{
  "dashboard": { ... },
  "folderId": 0,
  "overwrite": false
}

# Delete dashboard
DELETE /api/dashboards/uid/<uid>

# Get dashboard annotations
GET /api/annotations?dashboardId=<id>

Common operations:
- Create folder: POST /api/folders
- List folders: GET /api/folders
- Get alerts: GET /api/alerts
- Pause alert: POST /api/alerts/<id>/pause`,
    keywords: ["grafana", "dashboard", "api", "alerts"],
  },
  
  // =====================
  // CI/CD - JENKINS
  // =====================
  {
    id: "jenkins-001",
    category: "Jenkins",
    title: "Jenkins Pipeline Operations",
    content: `Jenkins API and CLI operations:

# Get all jobs
GET /api/json?tree=jobs[name,url,color]

# Trigger build
POST /job/<job>/build
POST /job/<job>/buildWithParameters?PARAM=value

# Get build status
GET /job/<job>/lastBuild/api/json

# Get console output
GET /job/<job>/<build>/consoleText

# Stop build
POST /job/<job>/<build>/stop

# Get queue
GET /queue/api/json

Jenkins CLI:
java -jar jenkins-cli.jar -s <url> build <job>
java -jar jenkins-cli.jar -s <url> console <job> <build>`,
    keywords: ["jenkins", "pipeline", "build", "ci", "cd"],
  },
  
  // =====================
  // VAULT
  // =====================
  {
    id: "vault-001",
    category: "Vault",
    title: "HashiCorp Vault Operations",
    content: `Vault CLI commands:

# Login
vault login <token>
vault login -method=userpass username=<user>

# KV Secrets (v2)
vault kv get secret/myapp
vault kv put secret/myapp key=value
vault kv delete secret/myapp

# List secrets
vault kv list secret/

# Enable secrets engine
vault secrets enable -path=mysecrets kv-v2

# Token management
vault token create
vault token lookup
vault token revoke <token>

# Policy management
vault policy list
vault policy read <policy>
vault policy write <policy> policy.hcl`,
    keywords: ["vault", "secrets", "token", "policy"],
    commands: ["vault kv get", "vault kv put", "vault login"],
  },
  
  // =====================
  // ALERTING
  // =====================
  {
    id: "alert-001",
    category: "Alerting",
    title: "Alertmanager Configuration",
    content: `Alertmanager concepts:

Severity Levels:
- critical: Immediate action required, pages on-call
- warning: Investigation needed, sends to Slack
- info: Informational, logged for review

Silences:
- Temporarily mute alerts during maintenance
- Use matchers to target specific alerts
- Set duration and add comment

Inhibition:
- Suppress lower-severity alerts when critical fires
- Prevents alert storms

Grouping:
- Group related alerts by labels
- Reduces notification noise
- Configure group_by in routes

API Endpoints:
- GET /api/v2/alerts - List active alerts
- POST /api/v2/silences - Create silence
- DELETE /api/v2/silence/<id> - Delete silence`,
    keywords: ["alertmanager", "alerts", "silence", "severity"],
  },
  
  // =====================
  // LIVEKIT VOICE
  // =====================
  {
    id: "livekit-001",
    category: "LiveKit",
    title: "LiveKit Voice Agent Architecture",
    content: `Voice Agent Pipeline (STT → LLM → TTS):

1. Audio Capture
   - Browser captures microphone audio
   - Stream to LiveKit room

2. Speech-to-Text (STT)
   - Whisper (local or API)
   - Deepgram
   - Azure Speech

3. LLM Processing
   - Claude (Anthropic)
   - GPT-4 (OpenAI)
   - Ollama (local)

4. Text-to-Speech (TTS)
   - ElevenLabs
   - Cartesia
   - Piper (local)

5. Audio Playback
   - Stream synthesized speech back to user

Environment Variables:
- LIVEKIT_URL: WebSocket URL
- LIVEKIT_API_KEY: API key
- LIVEKIT_API_SECRET: API secret`,
    keywords: ["livekit", "voice", "stt", "tts", "llm", "audio"],
  },
  
  // =====================
  // TROUBLESHOOTING
  // =====================
  {
    id: "ops-001",
    category: "Operations",
    title: "Common Troubleshooting Steps",
    content: `Troubleshooting Guide:

1. No Metrics from Target:
   - Verify exporter is running: Get-Service windows_exporter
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
   - Consider remote storage backends

5. Pod CrashLoopBackOff:
   - Check logs: kubectl logs <pod> --previous
   - Check resource limits
   - Verify image and command`,
    keywords: ["troubleshooting", "debug", "errors", "operations"],
  },
  
  // =====================
  // BEST PRACTICES
  // =====================
  {
    id: "bp-001",
    category: "Best Practices",
    title: "DevOps Best Practices",
    content: `Best Practices:

1. Alerting:
   - Use appropriate severity levels
   - Implement alert grouping to reduce noise
   - Configure escalation policies
   - Test alerts regularly

2. Monitoring:
   - Use recording rules for frequently-used queries
   - Implement appropriate scrape intervals
   - Archive old metrics to long-term storage
   - Monitor your monitoring (meta-monitoring)

3. Security:
   - Use HashiCorp Vault for secrets management
   - Implement TLS for all exporter connections
   - Regular audit of access permissions
   - Rotate credentials regularly

4. Capacity Planning:
   - Monitor Prometheus storage growth
   - Plan for 15% headroom on all resources
   - Review and prune unused metrics
   - Document runbooks for common issues`,
    keywords: ["best practices", "alerting", "performance", "security"],
  },
  
  // =====================
  // CONFIGURATION
  // =====================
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
  {
    id: "db-001",
    category: "Database Credentials",
    title: "Production Cluster Database Details",
    content: `Detailed credentials for the production Kubernetes cluster databases:

- PostgreSQL:
  Host: pg-cluster
  User: postgres
  Password: Le#!Finspot2026!
  Port: 5432

- MySQL:
  Host: mysql-master
  User: root
  Password: Le#!Finspot2026!
  Port: 3306

- MongoDB:
  Host: mongodb-svc
  User: root
  Password: Le#!Finspot2026!
  Port: 27017
  Application User: appuser / Le#!AppUser2026!

- Redis:
  Host: redis-master
  Password: Le#!Finspot2026!
  Port: 6379`,
    keywords: ["database", "postgres", "mysql", "mongodb", "redis", "credentials", "passwords"],
  },
];

// Simple RAG search function with improved scoring
export function searchKnowledgeBase(query: string): KnowledgeChunk[] {
  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/).filter(w => w.length > 2);
  
  const scored = LINKEDEYE_KNOWLEDGE_BASE.map(chunk => {
    let score = 0;
    
    // Exact title match (highest weight)
    if (chunk.title.toLowerCase().includes(queryLower)) {
      score += 15;
    }
    
    // Category match
    if (chunk.category.toLowerCase().includes(queryLower)) {
      score += 8;
    }
    
    // Keyword matches
    for (const keyword of chunk.keywords) {
      if (queryLower.includes(keyword)) {
        score += 5;
      }
      for (const word of queryWords) {
        if (keyword.includes(word) || word.includes(keyword)) {
          score += 3;
        }
      }
    }
    
    // Command matches
    if (chunk.commands) {
      for (const cmd of chunk.commands) {
        if (queryLower.includes(cmd.toLowerCase().split(' ')[1] || '')) {
          score += 4;
        }
      }
    }
    
    // Content matches
    for (const word of queryWords) {
      const matches = (chunk.content.toLowerCase().match(new RegExp(word, 'g')) || []).length;
      score += Math.min(matches, 3); // Cap at 3 per word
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

// Get all categories
export function getCategories(): string[] {
  const categories = new Set(LINKEDEYE_KNOWLEDGE_BASE.map(c => c.category));
  return Array.from(categories).sort();
}

// Get chunks by category
export function getChunksByCategory(category: string): KnowledgeChunk[] {
  return LINKEDEYE_KNOWLEDGE_BASE.filter(c => c.category === category);
}
