// n8n Workflow Definitions for Self-Hosted DevOps Automation
import { logger } from "./logger";

export interface N8nWorkflow {
  id: string;
  name: string;
  description: string;
  trigger: "voice" | "alert" | "schedule" | "manual";
  webhookPath: string;
  category: "deployment" | "monitoring" | "incident" | "cicd" | "kubernetes";
  parameters?: WorkflowParameter[];
  estimatedDuration: string;
}

export interface WorkflowParameter {
  name: string;
  type: "string" | "number" | "boolean" | "select";
  required: boolean;
  description: string;
  options?: string[];
  default?: string | number | boolean;
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: "pending" | "running" | "success" | "failed";
  startedAt: Date;
  completedAt?: Date;
  output?: string;
  error?: string;
}

// Pre-configured n8n workflows for DevOps
// Webhook paths match the n8n workflow JSON definitions with route parameters
export const N8N_WORKFLOWS: N8nWorkflow[] = [
  // Kubernetes Workflows - Using unified k8s/:action pattern
  {
    id: "k8s-pod-status",
    name: "Check Pod Status",
    description: "Get status of all pods in a namespace",
    trigger: "voice",
    webhookPath: "/webhook/k8s/pod-status",  // Maps to k8s/:action route
    category: "kubernetes",
    parameters: [
      { name: "namespace", type: "string", required: true, description: "Kubernetes namespace", default: "default" },
    ],
    estimatedDuration: "5s",
  },
  {
    id: "k8s-restart-deployment",
    name: "Restart Deployment",
    description: "Rolling restart of a Kubernetes deployment",
    trigger: "voice",
    webhookPath: "/webhook/k8s/restart",  // Maps to k8s/:action route
    category: "kubernetes",
    parameters: [
      { name: "deployment", type: "string", required: true, description: "Deployment name" },
      { name: "namespace", type: "string", required: true, description: "Namespace", default: "default" },
    ],
    estimatedDuration: "30s",
  },
  {
    id: "k8s-scale",
    name: "Scale Deployment",
    description: "Scale a deployment to specified replicas",
    trigger: "voice",
    webhookPath: "/webhook/k8s/scale",  // Maps to k8s/:action route
    category: "kubernetes",
    parameters: [
      { name: "deployment", type: "string", required: true, description: "Deployment name" },
      { name: "replicas", type: "number", required: true, description: "Number of replicas", default: 3 },
      { name: "namespace", type: "string", required: true, description: "Namespace", default: "default" },
    ],
    estimatedDuration: "15s",
  },
  {
    id: "k8s-logs",
    name: "Get Pod Logs",
    description: "Retrieve recent logs from a pod",
    trigger: "voice",
    webhookPath: "/webhook/k8s/logs",  // Maps to k8s/:action route
    category: "kubernetes",
    parameters: [
      { name: "pod", type: "string", required: true, description: "Pod name or partial match" },
      { name: "namespace", type: "string", required: true, description: "Namespace", default: "default" },
      { name: "lines", type: "number", required: false, description: "Number of lines", default: 100 },
    ],
    estimatedDuration: "5s",
  },

  // CI/CD Workflows
  {
    id: "cicd-trigger-build",
    name: "Trigger Build Pipeline",
    description: "Start a CI/CD build pipeline",
    trigger: "voice",
    webhookPath: "/webhook/cicd/build",
    category: "cicd",
    parameters: [
      { name: "project", type: "string", required: true, description: "Project/repo name" },
      { name: "branch", type: "string", required: false, description: "Branch to build", default: "main" },
    ],
    estimatedDuration: "2-10m",
  },
  {
    id: "cicd-deploy",
    name: "Deploy to Environment",
    description: "Deploy application to target environment",
    trigger: "voice",
    webhookPath: "/webhook/cicd/deploy",
    category: "deployment",
    parameters: [
      { name: "application", type: "string", required: true, description: "Application name" },
      { name: "environment", type: "select", required: true, description: "Target environment", options: ["staging", "production"] },
      { name: "version", type: "string", required: false, description: "Version/tag to deploy", default: "latest" },
    ],
    estimatedDuration: "5-15m",
  },
  {
    id: "cicd-rollback",
    name: "Rollback Deployment",
    description: "Rollback to previous deployment version",
    trigger: "voice",
    webhookPath: "/webhook/cicd/rollback",
    category: "deployment",
    parameters: [
      { name: "application", type: "string", required: true, description: "Application name" },
      { name: "environment", type: "select", required: true, description: "Target environment", options: ["staging", "production"] },
    ],
    estimatedDuration: "2-5m",
  },

  // Monitoring Workflows
  {
    id: "mon-metrics",
    name: "Get System Metrics",
    description: "Query Prometheus for current metrics",
    trigger: "voice",
    webhookPath: "/webhook/monitoring/metrics",
    category: "monitoring",
    parameters: [
      { name: "target", type: "string", required: true, description: "Target server or service" },
      { name: "metric", type: "select", required: true, description: "Metric type", options: ["cpu", "memory", "disk", "network"] },
    ],
    estimatedDuration: "3s",
  },
  {
    id: "mon-alerts",
    name: "Get Active Alerts",
    description: "List all active alerts from Alertmanager",
    trigger: "voice",
    webhookPath: "/webhook/monitoring/alerts",
    category: "monitoring",
    parameters: [
      { name: "severity", type: "select", required: false, description: "Filter by severity", options: ["critical", "warning", "info", "all"], default: "all" },
    ],
    estimatedDuration: "2s",
  },
  {
    id: "mon-silence",
    name: "Silence Alert",
    description: "Temporarily silence an alert",
    trigger: "voice",
    webhookPath: "/webhook/monitoring/silence",
    category: "monitoring",
    parameters: [
      { name: "alertname", type: "string", required: true, description: "Alert name to silence" },
      { name: "duration", type: "string", required: true, description: "Silence duration (e.g., 1h, 30m)", default: "1h" },
      { name: "reason", type: "string", required: true, description: "Reason for silencing" },
    ],
    estimatedDuration: "2s",
  },

  // Incident Workflows
  {
    id: "inc-create-room",
    name: "Create Incident Room",
    description: "Create LiveKit voice room for incident response",
    trigger: "alert",
    webhookPath: "/webhook/incident/create-room",
    category: "incident",
    parameters: [
      { name: "incident_id", type: "string", required: true, description: "Incident identifier" },
      { name: "severity", type: "select", required: true, description: "Incident severity", options: ["P1", "P2", "P3"] },
    ],
    estimatedDuration: "5s",
  },
  {
    id: "inc-notify",
    name: "Notify On-Call",
    description: "Send notification to on-call engineer",
    trigger: "alert",
    webhookPath: "/webhook/incident/notify",
    category: "incident",
    parameters: [
      { name: "message", type: "string", required: true, description: "Notification message" },
      { name: "channel", type: "select", required: false, description: "Notification channel", options: ["slack", "email", "pager"], default: "slack" },
    ],
    estimatedDuration: "2s",
  },
];

// Parse voice command to find matching workflow
export function parseVoiceCommand(command: string): { workflow: N8nWorkflow; params: Record<string, string | number | boolean> } | null {
  const commandLower = command.toLowerCase();
  
  // Keyword mappings to workflows
  const patterns: { keywords: string[]; workflowId: string; extractParams?: (cmd: string) => Record<string, any> }[] = [
    {
      keywords: ["pod status", "pods", "check pods", "kubernetes status"],
      workflowId: "k8s-pod-status",
      extractParams: (cmd) => {
        const nsMatch = cmd.match(/namespace[:\s]+(\w+)/i) || cmd.match(/in\s+(\w+)/i);
        return { namespace: nsMatch?.[1] || "production" };
      },
    },
    {
      keywords: ["restart", "rolling restart", "bounce"],
      workflowId: "k8s-restart-deployment",
      extractParams: (cmd) => {
        const deployMatch = cmd.match(/restart\s+(\w+)/i);
        return { deployment: deployMatch?.[1] || "", namespace: "production" };
      },
    },
    {
      keywords: ["scale", "replicas", "scale up", "scale down"],
      workflowId: "k8s-scale",
      extractParams: (cmd) => {
        const numMatch = cmd.match(/to\s+(\d+)/i) || cmd.match(/(\d+)\s+replicas/i);
        const deployMatch = cmd.match(/scale\s+(\w+)/i);
        return { 
          deployment: deployMatch?.[1] || "", 
          replicas: numMatch ? parseInt(numMatch[1]) : 3,
          namespace: "production" 
        };
      },
    },
    {
      keywords: ["logs", "show logs", "get logs", "tail logs"],
      workflowId: "k8s-logs",
      extractParams: (cmd) => {
        const podMatch = cmd.match(/logs?\s+(?:for\s+)?(\w+)/i);
        return { pod: podMatch?.[1] || "", namespace: "production", lines: 100 };
      },
    },
    {
      keywords: ["build", "trigger build", "start pipeline", "run pipeline"],
      workflowId: "cicd-trigger-build",
      extractParams: (cmd) => {
        const projectMatch = cmd.match(/build\s+(\w+)/i);
        const branchMatch = cmd.match(/branch\s+(\w+)/i);
        return { project: projectMatch?.[1] || "", branch: branchMatch?.[1] || "main" };
      },
    },
    {
      keywords: ["deploy", "release", "push to"],
      workflowId: "cicd-deploy",
      extractParams: (cmd) => {
        const envMatch = cmd.match(/to\s+(staging|production)/i);
        const appMatch = cmd.match(/deploy\s+(\w+)/i);
        return { 
          application: appMatch?.[1] || "", 
          environment: envMatch?.[1] || "staging",
          version: "latest"
        };
      },
    },
    {
      keywords: ["rollback", "revert", "go back"],
      workflowId: "cicd-rollback",
      extractParams: (cmd) => {
        const envMatch = cmd.match(/(staging|production)/i);
        const appMatch = cmd.match(/rollback\s+(\w+)/i);
        return { application: appMatch?.[1] || "", environment: envMatch?.[1] || "production" };
      },
    },
    {
      keywords: ["metrics", "cpu usage", "memory usage", "disk usage", "how much"],
      workflowId: "mon-metrics",
      extractParams: (cmd) => {
        let metric = "cpu";
        if (cmd.includes("memory") || cmd.includes("ram")) metric = "memory";
        if (cmd.includes("disk") || cmd.includes("storage")) metric = "disk";
        if (cmd.includes("network") || cmd.includes("bandwidth")) metric = "network";
        const targetMatch = cmd.match(/(?:on|for)\s+(\S+)/i);
        return { target: targetMatch?.[1] || "all", metric };
      },
    },
    {
      keywords: ["alerts", "active alerts", "what's firing", "problems"],
      workflowId: "mon-alerts",
      extractParams: (cmd) => {
        let severity = "all";
        if (cmd.includes("critical")) severity = "critical";
        if (cmd.includes("warning")) severity = "warning";
        return { severity };
      },
    },
    {
      keywords: ["silence", "mute", "suppress"],
      workflowId: "mon-silence",
      extractParams: (cmd) => {
        const alertMatch = cmd.match(/silence\s+(\w+)/i);
        const durationMatch = cmd.match(/for\s+(\d+[hm])/i);
        return { 
          alertname: alertMatch?.[1] || "", 
          duration: durationMatch?.[1] || "1h",
          reason: "Silenced via voice command"
        };
      },
    },
    {
      keywords: ["incident room", "war room", "create room"],
      workflowId: "inc-create-room",
      extractParams: () => ({ incident_id: `INC-${Date.now()}`, severity: "P2" }),
    },
    {
      keywords: ["notify", "page", "alert team", "call oncall"],
      workflowId: "inc-notify",
      extractParams: (cmd) => {
        return { message: cmd, channel: "slack" };
      },
    },
  ];
  
  for (const pattern of patterns) {
    if (pattern.keywords.some(kw => commandLower.includes(kw))) {
      const workflow = N8N_WORKFLOWS.find(w => w.id === pattern.workflowId);
      if (workflow) {
        const params = pattern.extractParams ? pattern.extractParams(command) : {};
        return { workflow, params };
      }
    }
  }
  
  return null;
}

// Simulated workflow execution
export function executeWorkflow(
  workflow: N8nWorkflow, 
  params: Record<string, any>,
  n8nBaseUrl: string
): Promise<WorkflowExecution> {
  const execution: WorkflowExecution = {
    id: `exec-${Date.now()}`,
    workflowId: workflow.id,
    status: "pending",
    startedAt: new Date(),
  };
  
  // In real implementation, this would call the n8n webhook
  logger.info(`[n8n:Sim] Triggering workflow: ${workflow.name}`, { 
    url: `${n8nBaseUrl}${workflow.webhookPath}`,
    params
  });
  
  return new Promise((resolve) => {
    execution.status = "running";
    
    // Simulate execution time
    const duration = parseInt(workflow.estimatedDuration) * 1000 || 2000;
    setTimeout(() => {
      execution.status = "success";
      execution.completedAt = new Date();
      execution.output = generateMockOutput(workflow, params);
      resolve(execution);
    }, Math.min(duration, 3000));
  });
}

function generateMockOutput(workflow: N8nWorkflow, params: Record<string, any>): string {
  switch (workflow.id) {
    case "k8s-pod-status":
      return `Namespace: ${params.namespace}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ api-gateway-7d4f5c8b9-x2k4l      Running   2d
✅ api-gateway-7d4f5c8b9-m8n2p      Running   2d
✅ auth-service-5c6d7e8f-q1w2e      Running   5d
✅ payment-service-3a4b5c-r3t4y     Running   1d
⚠️  cache-redis-0                   Pending   10m
✅ database-postgres-0              Running   15d
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total: 6 pods (5 Running, 1 Pending)`;

    case "k8s-restart-deployment":
      return `Rolling restart initiated for ${params.deployment}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Namespace: ${params.namespace}
Old pods terminating...
New pods starting: 3/3
✅ Rollout complete`;

    case "k8s-scale":
      return `Scaling ${params.deployment} to ${params.replicas} replicas
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Previous: 2 replicas
Target: ${params.replicas} replicas
✅ Scaling complete`;

    case "k8s-logs":
      return `[2026-01-21 17:20:15] INFO  Starting request handler
[2026-01-21 17:20:15] DEBUG Processing incoming request
[2026-01-21 17:20:16] INFO  Request completed in 45ms
[2026-01-21 17:20:18] WARN  High latency detected: 250ms
[2026-01-21 17:20:19] INFO  Health check passed`;

    case "mon-metrics":
      return `Metrics for ${params.target}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${params.metric.toUpperCase()} Usage: ${Math.floor(Math.random() * 30 + 40)}%
Status: Normal
Last updated: ${new Date().toISOString()}`;

    case "mon-alerts":
      return `Active Alerts (${params.severity})
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔴 CRITICAL: HighCPUUsage on prod-app-01 (92%)
🟡 WARNING: DiskSpaceRunningLow on db-01 (82%)
🟡 WARNING: HighMemoryUsage on cache-01 (78%)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total: 3 active alerts`;

    case "cicd-deploy":
      return `Deployment started: ${params.application}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Environment: ${params.environment}
Version: ${params.version}
Pipeline: #1247 running...
✅ Deployment successful`;

    default:
      return `Workflow ${workflow.name} completed successfully`;
  }
}
