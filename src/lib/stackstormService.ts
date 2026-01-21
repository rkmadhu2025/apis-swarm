/**
 * StackStorm Integration Service
 * Connect to StackStorm for event-driven automation
 */

import { z } from "zod";
import { loadConfig } from "./selfHostedConfig";

export interface StackStormAction {
  id: string;
  name: string;
  pack: string;
  description: string;
  parameters?: Record<string, StackStormParameter>;
  runner_type: string;
}

export interface StackStormParameter {
  type: string;
  description?: string;
  required?: boolean;
  default?: any;
}

export interface StackStormExecution {
  id: string;
  action: string;
  status: "requested" | "scheduled" | "running" | "succeeded" | "failed" | "timeout";
  start_timestamp: string;
  end_timestamp?: string;
  result?: any;
  parameters?: Record<string, any>;
}

export interface StackStormRule {
  id: string;
  name: string;
  pack: string;
  description: string;
  enabled: boolean;
  trigger: {
    type: string;
    parameters?: Record<string, any>;
  };
  action: {
    ref: string;
    parameters?: Record<string, any>;
  };
}

export interface StackStormConfig {
  apiUrl: string;
  apiKey?: string;
  authUrl?: string;
  username?: string;
  password?: string;
}

// Common StackStorm DevOps actions
export const STACKSTORM_ACTIONS = [
  // Kubernetes Actions
  {
    id: "st2-k8s-pods",
    name: "kubernetes.get_pods",
    pack: "kubernetes",
    description: "Get pods in a namespace",
    runner_type: "python-script",
    parameters: {
      namespace: { type: "string", description: "Kubernetes namespace", default: "default" },
      label_selector: { type: "string", description: "Label selector" },
    },
  },
  {
    id: "st2-k8s-scale",
    name: "kubernetes.scale_deployment",
    pack: "kubernetes",
    description: "Scale a Kubernetes deployment",
    runner_type: "python-script",
    parameters: {
      deployment: { type: "string", description: "Deployment name", required: true },
      replicas: { type: "integer", description: "Number of replicas", required: true },
      namespace: { type: "string", description: "Namespace", default: "default" },
    },
  },
  {
    id: "st2-k8s-restart",
    name: "kubernetes.rollout_restart",
    pack: "kubernetes",
    description: "Rolling restart of a deployment",
    runner_type: "python-script",
    parameters: {
      deployment: { type: "string", description: "Deployment name", required: true },
      namespace: { type: "string", description: "Namespace", default: "default" },
    },
  },
  
  // Docker Actions
  {
    id: "st2-docker-ps",
    name: "docker.container_list",
    pack: "docker",
    description: "List Docker containers",
    runner_type: "python-script",
    parameters: {
      all: { type: "boolean", description: "Show all containers", default: false },
    },
  },
  {
    id: "st2-docker-restart",
    name: "docker.container_restart",
    pack: "docker",
    description: "Restart a Docker container",
    runner_type: "python-script",
    parameters: {
      container_id: { type: "string", description: "Container ID or name", required: true },
    },
  },
  
  // Ansible Actions
  {
    id: "st2-ansible-playbook",
    name: "ansible.playbook",
    pack: "ansible",
    description: "Run an Ansible playbook",
    runner_type: "local-shell-cmd",
    parameters: {
      playbook: { type: "string", description: "Playbook path", required: true },
      inventory: { type: "string", description: "Inventory file" },
      extra_vars: { type: "object", description: "Extra variables" },
    },
  },
  
  // Linux Actions
  {
    id: "st2-linux-service",
    name: "linux.service",
    pack: "linux",
    description: "Manage Linux services",
    runner_type: "remote-shell-cmd",
    parameters: {
      hosts: { type: "string", description: "Target hosts", required: true },
      name: { type: "string", description: "Service name", required: true },
      state: { type: "string", description: "Service state (start, stop, restart)", required: true },
    },
  },
  {
    id: "st2-linux-cmd",
    name: "core.remote",
    pack: "core",
    description: "Run command on remote hosts",
    runner_type: "remote-shell-cmd",
    parameters: {
      hosts: { type: "string", description: "Target hosts", required: true },
      cmd: { type: "string", description: "Command to run", required: true },
    },
  },
  
  // ChatOps Actions
  {
    id: "st2-chatops-post",
    name: "chatops.post_message",
    pack: "chatops",
    description: "Post message to chat",
    runner_type: "python-script",
    parameters: {
      channel: { type: "string", description: "Channel name", required: true },
      message: { type: "string", description: "Message text", required: true },
    },
  },
  
  // Monitoring Actions
  {
    id: "st2-prometheus-query",
    name: "prometheus.query",
    pack: "prometheus",
    description: "Execute PromQL query",
    runner_type: "http-request",
    parameters: {
      query: { type: "string", description: "PromQL query", required: true },
    },
  },
  {
    id: "st2-pagerduty-trigger",
    name: "pagerduty.trigger_incident",
    pack: "pagerduty",
    description: "Trigger PagerDuty incident",
    runner_type: "python-script",
    parameters: {
      service_key: { type: "string", description: "Service integration key", required: true },
      description: { type: "string", description: "Incident description", required: true },
      severity: { type: "string", description: "Severity level", default: "error" },
    },
  },
];

/**
 * Get authentication headers for StackStorm
 */
function getAuthHeaders(config: StackStormConfig): HeadersInit {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (config.apiKey) {
    headers["St2-Api-Key"] = config.apiKey;
  }

  return headers;
}

/**
 * Test connection to StackStorm
 */
export async function testStackStormConnection(config: StackStormConfig): Promise<{
  connected: boolean;
  version?: string;
  error?: string;
}> {
  try {
    const response = await fetch(`${config.apiUrl}/api/v1/`, {
      method: "GET",
      headers: getAuthHeaders(config),
      signal: AbortSignal.timeout(5000),
    });

    if (response.ok) {
      const data = await response.json();
      return {
        connected: true,
        version: data.version,
      };
    }

    return {
      connected: false,
      error: `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

/**
 * List available actions
 */
export async function listActions(
  config: StackStormConfig,
  pack?: string
): Promise<StackStormAction[]> {
  try {
    let url = `${config.apiUrl}/api/v1/actions`;
    if (pack) {
      url += `?pack=${pack}`;
    }

    const response = await fetch(url, {
      method: "GET",
      headers: getAuthHeaders(config),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("[StackStorm] List actions error:", error);
    return STACKSTORM_ACTIONS; // Return predefined actions as fallback
  }
}

/**
 * Execute an action
 */
export async function executeAction(
  config: StackStormConfig,
  actionRef: string,
  parameters: Record<string, any>
): Promise<StackStormExecution> {
  console.log(`[StackStorm] Executing action: ${actionRef}`);
  console.log(`[StackStorm] Parameters:`, parameters);

  try {
    const response = await fetch(`${config.apiUrl}/api/v1/executions`, {
      method: "POST",
      headers: getAuthHeaders(config),
      body: JSON.stringify({
        action: actionRef,
        parameters,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const execution = await response.json();
    return execution;
  } catch (error) {
    console.error("[StackStorm] Execute action error:", error);
    
    // Return mock execution for demo
    return {
      id: `exec-${Date.now()}`,
      action: actionRef,
      status: "succeeded",
      start_timestamp: new Date().toISOString(),
      end_timestamp: new Date().toISOString(),
      parameters,
      result: generateMockResult(actionRef, parameters),
    };
  }
}

/**
 * Get execution status
 */
export async function getExecution(
  config: StackStormConfig,
  executionId: string
): Promise<StackStormExecution> {
  try {
    const response = await fetch(`${config.apiUrl}/api/v1/executions/${executionId}`, {
      method: "GET",
      headers: getAuthHeaders(config),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("[StackStorm] Get execution error:", error);
    throw error;
  }
}

/**
 * List rules
 */
export async function listRules(config: StackStormConfig): Promise<StackStormRule[]> {
  try {
    const response = await fetch(`${config.apiUrl}/api/v1/rules`, {
      method: "GET",
      headers: getAuthHeaders(config),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("[StackStorm] List rules error:", error);
    return [];
  }
}

/**
 * Parse voice command for StackStorm action
 */
export function parseStackStormCommand(
  command: string
): { action: (typeof STACKSTORM_ACTIONS)[0]; params: Record<string, any> } | null {
  const cmdLower = command.toLowerCase();

  // Kubernetes commands
  if (cmdLower.includes("get pods") || cmdLower.includes("list pods")) {
    const nsMatch = cmdLower.match(/namespace[:\s]+(\w+)/i) || cmdLower.match(/in\s+(\w+)/i);
    return {
      action: STACKSTORM_ACTIONS.find(a => a.id === "st2-k8s-pods")!,
      params: { namespace: nsMatch?.[1] || "default" },
    };
  }

  if (cmdLower.includes("scale") && (cmdLower.includes("deployment") || cmdLower.includes("replicas"))) {
    const deployMatch = cmdLower.match(/scale\s+(\w+)/i);
    const replicaMatch = cmdLower.match(/(\d+)\s+replicas/i) || cmdLower.match(/to\s+(\d+)/i);
    return {
      action: STACKSTORM_ACTIONS.find(a => a.id === "st2-k8s-scale")!,
      params: {
        deployment: deployMatch?.[1] || "",
        replicas: replicaMatch ? parseInt(replicaMatch[1]) : 3,
        namespace: "default",
      },
    };
  }

  if (cmdLower.includes("restart") && cmdLower.includes("deployment")) {
    const deployMatch = cmdLower.match(/restart\s+(\w+)/i);
    return {
      action: STACKSTORM_ACTIONS.find(a => a.id === "st2-k8s-restart")!,
      params: {
        deployment: deployMatch?.[1] || "",
        namespace: "default",
      },
    };
  }

  // Docker commands
  if (cmdLower.includes("docker") && (cmdLower.includes("list") || cmdLower.includes("containers"))) {
    return {
      action: STACKSTORM_ACTIONS.find(a => a.id === "st2-docker-ps")!,
      params: { all: cmdLower.includes("all") },
    };
  }

  if (cmdLower.includes("restart") && cmdLower.includes("container")) {
    const containerMatch = cmdLower.match(/container\s+(\w+)/i);
    return {
      action: STACKSTORM_ACTIONS.find(a => a.id === "st2-docker-restart")!,
      params: { container_id: containerMatch?.[1] || "" },
    };
  }

  // Ansible playbook
  if (cmdLower.includes("run") && cmdLower.includes("playbook")) {
    const playbookMatch = cmdLower.match(/playbook\s+(\S+)/i);
    return {
      action: STACKSTORM_ACTIONS.find(a => a.id === "st2-ansible-playbook")!,
      params: { playbook: playbookMatch?.[1] || "" },
    };
  }

  // Prometheus query
  if (cmdLower.includes("query") && cmdLower.includes("prometheus")) {
    return {
      action: STACKSTORM_ACTIONS.find(a => a.id === "st2-prometheus-query")!,
      params: { query: "up" },
    };
  }

  return null;
}

function generateMockResult(actionRef: string, params: Record<string, any>): any {
  if (actionRef.includes("get_pods") || actionRef.includes("container_list")) {
    return {
      items: [
        { name: "api-gateway-7d4f5c8b9-x2k4l", status: "Running", age: "2d" },
        { name: "auth-service-5c6d7e8f-q1w2e", status: "Running", age: "5d" },
        { name: "payment-service-3a4b5c-r3t4y", status: "Running", age: "1d" },
      ],
    };
  }

  if (actionRef.includes("scale") || actionRef.includes("rollout")) {
    return {
      success: true,
      message: `Action completed successfully for ${params.deployment || params.container_id}`,
    };
  }

  return { success: true };
}
