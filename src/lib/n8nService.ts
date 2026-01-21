import { z } from "zod";
import { loadConfig } from "./selfHostedConfig";
import { type N8nWorkflow, type WorkflowExecution } from "./n8nWorkflows";

// Input validation schemas
const webhookParamsSchema = z.record(
  z.string().max(100),
  z.union([
    z.string().max(1000),
    z.number(),
    z.boolean(),
  ])
);

// n8n webhook response schema
const n8nResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z.any().optional(),
  message: z.string().optional(),
  error: z.string().optional(),
}).passthrough();

export interface N8nConnectionStatus {
  connected: boolean;
  version?: string;
  error?: string;
  lastChecked: Date;
}

export interface N8nExecutionResult {
  execution: WorkflowExecution;
  rawResponse?: unknown;
}

// Build authentication headers
function getAuthHeaders(apiKey?: string): HeadersInit {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (apiKey) {
    // n8n supports Bearer token authentication
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  return headers;
}

// Test connection to n8n instance
export async function testN8nConnection(): Promise<N8nConnectionStatus> {
  const config = loadConfig();
  const baseUrl = config.n8n.baseUrl;

  if (!baseUrl) {
    return {
      connected: false,
      error: "n8n base URL not configured",
      lastChecked: new Date(),
    };
  }

  try {
    // Try to reach n8n health endpoint
    const response = await fetch(`${baseUrl}/healthz`, {
      method: "GET",
      headers: getAuthHeaders(config.n8n.apiKey),
      signal: AbortSignal.timeout(5000),
    });

    if (response.ok) {
      return {
        connected: true,
        version: response.headers.get("x-n8n-version") || "unknown",
        lastChecked: new Date(),
      };
    }

    // If healthz fails, try the webhook base path
    const webhookTest = await fetch(`${baseUrl}${config.n8n.webhookPath}`, {
      method: "GET",
      headers: getAuthHeaders(config.n8n.apiKey),
      signal: AbortSignal.timeout(5000),
    });

    return {
      connected: webhookTest.status !== 0,
      error: webhookTest.ok ? undefined : `HTTP ${webhookTest.status}`,
      lastChecked: new Date(),
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Connection failed";
    return {
      connected: false,
      error: errorMessage.includes("timeout") ? "Connection timeout" : errorMessage,
      lastChecked: new Date(),
    };
  }
}

// Execute a workflow via webhook
export async function executeN8nWorkflow(
  workflow: N8nWorkflow,
  params: Record<string, string | number | boolean>
): Promise<N8nExecutionResult> {
  const config = loadConfig();
  const baseUrl = config.n8n.baseUrl;
  const webhookUrl = `${baseUrl}${workflow.webhookPath}`;

  // Validate parameters
  const validationResult = webhookParamsSchema.safeParse(params);
  if (!validationResult.success) {
    return {
      execution: {
        id: `exec-${Date.now()}`,
        workflowId: workflow.id,
        status: "failed",
        startedAt: new Date(),
        completedAt: new Date(),
        error: `Invalid parameters: ${validationResult.error.message}`,
      },
    };
  }

  const execution: WorkflowExecution = {
    id: `exec-${Date.now()}`,
    workflowId: workflow.id,
    status: "running",
    startedAt: new Date(),
  };

  console.log(`[n8n] Triggering workflow: ${workflow.name}`);
  console.log(`[n8n] Webhook URL: ${webhookUrl}`);
  console.log(`[n8n] Parameters:`, params);

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: getAuthHeaders(config.n8n.apiKey),
      body: JSON.stringify({
        ...params,
        _source: "devops-voice-agent",
        _timestamp: new Date().toISOString(),
        _workflowId: workflow.id,
      }),
      signal: AbortSignal.timeout(30000), // 30 second timeout
    });

    const responseText = await response.text();
    let responseData: unknown;

    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = { raw: responseText };
    }

    if (!response.ok) {
      execution.status = "failed";
      execution.completedAt = new Date();
      execution.error = `HTTP ${response.status}: ${response.statusText}`;
      
      if (response.status === 401 || response.status === 403) {
        execution.error = "Authentication failed. Check your n8n API key.";
      } else if (response.status === 404) {
        execution.error = `Webhook not found: ${workflow.webhookPath}. Ensure the workflow is active.`;
      }

      return { execution, rawResponse: responseData };
    }

    // Parse successful response
    const parsed = n8nResponseSchema.safeParse(responseData);
    
    execution.status = "success";
    execution.completedAt = new Date();
    execution.output = formatWorkflowOutput(workflow, responseData);

    return { execution, rawResponse: responseData };

  } catch (error) {
    execution.status = "failed";
    execution.completedAt = new Date();

    if (error instanceof Error) {
      if (error.name === "TimeoutError" || error.message.includes("timeout")) {
        execution.error = "Request timed out. The workflow may still be running.";
      } else if (error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
        execution.error = `Cannot reach n8n at ${baseUrl}. Check if n8n is running.`;
      } else {
        execution.error = error.message;
      }
    } else {
      execution.error = "Unknown error occurred";
    }

    return { execution };
  }
}

// Format workflow output for display
function formatWorkflowOutput(workflow: N8nWorkflow, response: unknown): string {
  if (!response) {
    return "Workflow executed successfully (no output)";
  }

  if (typeof response === "string") {
    return response;
  }

  if (typeof response === "object" && response !== null) {
    const obj = response as Record<string, unknown>;
    
    // Handle common n8n response patterns
    if (obj.message && typeof obj.message === "string") {
      return obj.message;
    }

    if (obj.data) {
      return formatOutputData(obj.data);
    }

    if (obj.result) {
      return formatOutputData(obj.result);
    }

    // Handle array responses (like pod lists)
    if (Array.isArray(response)) {
      return formatArrayOutput(response, workflow);
    }

    // Pretty print the response
    return JSON.stringify(response, null, 2);
  }

  return String(response);
}

function formatOutputData(data: unknown): string {
  if (typeof data === "string") {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item, i) => `${i + 1}. ${formatOutputData(item)}`).join("\n");
  }

  if (typeof data === "object" && data !== null) {
    return JSON.stringify(data, null, 2);
  }

  return String(data);
}

function formatArrayOutput(arr: unknown[], workflow: N8nWorkflow): string {
  // Format based on workflow type
  if (workflow.id.includes("pod") || workflow.category === "kubernetes") {
    return arr.map((item: any) => {
      if (item.name && item.status) {
        const icon = item.status === "Running" ? "✅" : item.status === "Pending" ? "⏳" : "❌";
        return `${icon} ${item.name} - ${item.status}`;
      }
      return JSON.stringify(item);
    }).join("\n");
  }

  if (workflow.id.includes("alert") || workflow.category === "monitoring") {
    return arr.map((item: any) => {
      if (item.labels?.alertname) {
        const severity = item.labels?.severity || "unknown";
        const icon = severity === "critical" ? "🔴" : severity === "warning" ? "🟡" : "🔵";
        return `${icon} ${item.labels.alertname} (${severity})`;
      }
      return JSON.stringify(item);
    }).join("\n");
  }

  return JSON.stringify(arr, null, 2);
}

// Batch execute multiple workflows
export async function batchExecuteWorkflows(
  workflows: { workflow: N8nWorkflow; params: Record<string, any> }[]
): Promise<N8nExecutionResult[]> {
  const results = await Promise.allSettled(
    workflows.map(({ workflow, params }) => executeN8nWorkflow(workflow, params))
  );

  return results.map((result, index) => {
    if (result.status === "fulfilled") {
      return result.value;
    }
    return {
      execution: {
        id: `exec-${Date.now()}-${index}`,
        workflowId: workflows[index].workflow.id,
        status: "failed" as const,
        startedAt: new Date(),
        completedAt: new Date(),
        error: result.reason?.message || "Unknown error",
      },
    };
  });
}

// Get workflow execution history (mock - would need n8n API)
export function getRecentExecutions(): WorkflowExecution[] {
  const stored = localStorage.getItem("n8n-executions");
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  return [];
}

// Save execution to history
export function saveExecution(execution: WorkflowExecution): void {
  const existing = getRecentExecutions();
  const updated = [execution, ...existing].slice(0, 50); // Keep last 50
  localStorage.setItem("n8n-executions", JSON.stringify(updated));
}
