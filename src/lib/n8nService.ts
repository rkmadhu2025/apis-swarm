import { z } from "zod";
import { loadConfig } from "./selfHostedConfig";
import { type N8nWorkflow, type WorkflowExecution } from "./n8nWorkflows";
import { logger } from "./logger";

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

// Retry configuration for production reliability
interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  retryableStatuses: number[];
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  retryableStatuses: [408, 429, 500, 502, 503, 504],
};

// Sleep utility for retry delays
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Calculate exponential backoff with jitter
function getRetryDelay(attempt: number, config: RetryConfig): number {
  const exponentialDelay = config.baseDelay * Math.pow(2, attempt);
  const jitter = Math.random() * 0.3 * exponentialDelay;
  return Math.min(exponentialDelay + jitter, config.maxDelay);
}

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

// Test connection to n8n instance with comprehensive checks
export async function testN8nConnection(): Promise<N8nConnectionStatus> {
  const config = loadConfig();
  const baseUrl = config.n8n.baseUrl;
  const apiToken = import.meta.env.VITE_N8N_API_TOKEN || config.n8n.apiKey;

  if (!baseUrl) {
    return {
      connected: false,
      error: "n8n base URL not configured",
      lastChecked: new Date(),
    };
  }

  // Validate URL format
  try {
    new URL(baseUrl);
  } catch {
    return {
      connected: false,
      error: "Invalid n8n URL format",
      lastChecked: new Date(),
    };
  }

  const headers: HeadersInit = {
    "Accept": "application/json",
    "Content-Type": "application/json",
  };

  if (apiToken) {
    headers["Authorization"] = `Bearer ${apiToken}`;
  }

  // Test endpoints in order of preference
  const testEndpoints = [
    { path: "/healthz", method: "GET", requiresAuth: false },
    { path: "/api/v1/workflows", method: "GET", requiresAuth: true },
    { path: "/", method: "HEAD", requiresAuth: false },
  ];

  for (const endpoint of testEndpoints) {
    try {
      const testHeaders = endpoint.requiresAuth ? headers : { "Accept": "application/json" };

      const response = await fetch(`${baseUrl}${endpoint.path}`, {
        method: endpoint.method,
        headers: testHeaders,
        signal: AbortSignal.timeout(10000),
      });

      if (response.ok) {
        const version = response.headers.get("x-n8n-version") || undefined;
        logger.info("[n8n] Connection test successful", {
          endpoint: endpoint.path,
          version
        });

        return {
          connected: true,
          version,
          lastChecked: new Date(),
        };
      }

      // If 401/403 on authenticated endpoint, connection works but auth failed
      if ((response.status === 401 || response.status === 403) && endpoint.requiresAuth) {
        return {
          connected: true,
          version: response.headers.get("x-n8n-version") || undefined,
          error: "Authentication required - check API token",
          lastChecked: new Date(),
        };
      }

    } catch (error) {
      // Continue to next endpoint
      logger.debug(`[n8n] Endpoint ${endpoint.path} check failed`, {
        error: error instanceof Error ? error.message : "Unknown"
      });
    }
  }

  // All endpoints failed
  logger.warn("[n8n] All connection tests failed", { baseUrl });

  return {
    connected: false,
    error: "Cannot reach n8n server. Check URL and network connectivity.",
    lastChecked: new Date(),
  };
}

// Test if a specific workflow webhook is accessible
export async function testWorkflowWebhook(workflow: N8nWorkflow): Promise<{
  accessible: boolean;
  error?: string;
}> {
  const config = loadConfig();
  const baseUrl = config.n8n.baseUrl;
  const webhookUrl = `${baseUrl}${workflow.webhookPath}`;

  try {
    // Use OPTIONS request to check if webhook exists without triggering it
    const response = await fetch(webhookUrl, {
      method: "OPTIONS",
      headers: {
        "Accept": "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });

    // n8n webhooks typically return 200 or 204 for OPTIONS
    if (response.ok || response.status === 204) {
      return { accessible: true };
    }

    // 404 means workflow not found or not active
    if (response.status === 404) {
      return {
        accessible: false,
        error: "Workflow webhook not found. Ensure the workflow is active in n8n."
      };
    }

    return {
      accessible: false,
      error: `Unexpected response: HTTP ${response.status}`
    };

  } catch (error) {
    return {
      accessible: false,
      error: error instanceof Error ? error.message : "Connection failed"
    };
  }
}

// Execute a workflow via webhook with retry logic
export async function executeN8nWorkflow(
  workflow: N8nWorkflow,
  params: Record<string, string | number | boolean>,
  retryConfig: Partial<RetryConfig> = {}
): Promise<N8nExecutionResult> {
  const config = loadConfig();
  const baseUrl = config.n8n.baseUrl;
  const webhookUrl = `${baseUrl}${workflow.webhookPath}`;
  const finalRetryConfig = { ...DEFAULT_RETRY_CONFIG, ...retryConfig };

  // Validate parameters
  const validationResult = webhookParamsSchema.safeParse(params);
  if (!validationResult.success) {
    logger.error("[n8n] Parameter validation failed", {
      workflow: workflow.id,
      error: validationResult.error.message
    });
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

  logger.info(`[n8n] Triggering workflow: ${workflow.name}`, {
    webhookUrl,
    params: Object.keys(params),
    maxRetries: finalRetryConfig.maxRetries
  });

  let lastError: Error | null = null;
  let lastResponse: Response | null = null;

  // Retry loop for transient failures
  for (let attempt = 0; attempt <= finalRetryConfig.maxRetries; attempt++) {
    try {
      if (attempt > 0) {
        const delay = getRetryDelay(attempt - 1, finalRetryConfig);
        logger.info(`[n8n] Retry attempt ${attempt}/${finalRetryConfig.maxRetries} after ${delay}ms`, {
          workflow: workflow.id
        });
        await sleep(delay);
      }

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: getAuthHeaders(config.n8n.apiKey),
        body: JSON.stringify({
          ...params,
          _source: "devops-voice-agent",
          _timestamp: new Date().toISOString(),
          _workflowId: workflow.id,
          _attempt: attempt + 1,
        }),
        signal: AbortSignal.timeout(30000), // 30 second timeout per request
      });

      lastResponse = response;

      // Check if we should retry based on status code
      if (!response.ok && finalRetryConfig.retryableStatuses.includes(response.status)) {
        if (attempt < finalRetryConfig.maxRetries) {
          logger.warn(`[n8n] Retryable error ${response.status}, will retry`, {
            workflow: workflow.id,
            attempt
          });
          continue;
        }
      }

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

        if (response.status === 401 || response.status === 403) {
          execution.error = "Authentication failed. Check your n8n API key or workflow permissions.";
        } else if (response.status === 404) {
          execution.error = `Webhook not found: ${workflow.webhookPath}. Ensure the workflow is active in n8n.`;
        } else if (response.status === 400) {
          execution.error = `Bad request: The workflow rejected the parameters. ${responseText}`;
        } else {
          execution.error = `HTTP ${response.status}: ${response.statusText}`;
        }

        logger.error(`[n8n] Workflow execution failed`, {
          workflow: workflow.id,
          status: response.status,
          error: execution.error
        });

        return { execution, rawResponse: responseData };
      }

      // Parse and validate successful response
      const parsed = n8nResponseSchema.safeParse(responseData);

      if (!parsed.success) {
        logger.warn(`[n8n] Response validation warning`, {
          workflow: workflow.id,
          issues: parsed.error.issues.map(i => i.message),
        });
        // Continue anyway - schema is permissive with passthrough
      }

      execution.status = "success";
      execution.completedAt = new Date();
      execution.output = formatWorkflowOutput(workflow, parsed.success ? parsed.data : responseData);

      logger.info(`[n8n] Workflow completed successfully`, {
        workflow: workflow.id,
        duration: execution.completedAt.getTime() - execution.startedAt.getTime()
      });

      // Save to execution history
      saveExecution(execution);

      return { execution, rawResponse: responseData };

    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Check if error is retryable
      const isRetryable = lastError.name === "TimeoutError" ||
                          lastError.message.includes("timeout") ||
                          lastError.message.includes("Failed to fetch") ||
                          lastError.message.includes("NetworkError") ||
                          lastError.message.includes("ECONNREFUSED");

      if (isRetryable && attempt < finalRetryConfig.maxRetries) {
        logger.warn(`[n8n] Retryable network error, will retry`, {
          workflow: workflow.id,
          attempt,
          error: lastError.message
        });
        continue;
      }

      break;
    }
  }

  // All retries exhausted
  execution.status = "failed";
  execution.completedAt = new Date();

  if (lastError) {
    if (lastError.name === "TimeoutError" || lastError.message.includes("timeout")) {
      execution.error = "Request timed out after all retries. The n8n server may be overloaded.";
    } else if (lastError.message.includes("Failed to fetch") || lastError.message.includes("NetworkError")) {
      execution.error = `Cannot reach n8n at ${baseUrl}. Check if n8n is running and accessible.`;
    } else if (lastError.message.includes("ECONNREFUSED")) {
      execution.error = `Connection refused to ${baseUrl}. n8n server may not be running.`;
    } else {
      execution.error = lastError.message;
    }
  } else if (lastResponse) {
    execution.error = `HTTP ${lastResponse.status}: ${lastResponse.statusText}`;
  } else {
    execution.error = "Unknown error occurred after all retries";
  }

  logger.error(`[n8n] Workflow execution failed after retries`, {
    workflow: workflow.id,
    error: execution.error,
    retries: finalRetryConfig.maxRetries
  });

  // Save failed execution to history
  saveExecution(execution);

  return { execution };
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
