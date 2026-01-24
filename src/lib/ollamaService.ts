/**
 * Ollama LLM Service
 * Connects to self-hosted Ollama for AI-powered responses
 * Supports streaming and non-streaming chat completions
 */

import { loadConfig } from "./selfHostedConfig";
import { getRAGContext } from "./knowledgeBase";
import { logger } from "./logger";

export interface OllamaMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OllamaResponse {
  model: string;
  message: OllamaMessage;
  done: boolean;
  total_duration?: number;
  eval_count?: number;
}

export interface OllamaModel {
  name: string;
  size: number;
  digest: string;
  modified_at: string;
}

export interface OllamaConnectionStatus {
  connected: boolean;
  models?: OllamaModel[];
  error?: string;
  latency?: number;
}

const DEVOPS_SYSTEM_PROMPT = `You are a DevOps AI Assistant for the LinkedEye-FinSpot Enterprise ITSM Platform. You help engineers with:

- Kubernetes cluster management (kubectl commands, pod troubleshooting, deployments)
- Docker container operations (logs, exec, compose)
- Prometheus monitoring and PromQL queries
- Grafana dashboards and alerts
- CI/CD pipelines (Jenkins, ArgoCD, GitHub Actions)
- Infrastructure as Code (Terraform, Ansible)
- Incident response and troubleshooting
- n8n workflow automation
- HashiCorp Vault secrets management

Guidelines:
- Provide concise, actionable answers
- Include relevant commands and code snippets
- Reference the LinkedEye documentation when applicable
- Suggest automation workflows when appropriate
- For critical actions, recommend testing in staging first
- Use proper formatting with markdown code blocks

You have access to the following context from the knowledge base:
`;

/**
 * Get auth headers for Ollama requests
 */
function getOllamaHeaders(): HeadersInit {
  const config = loadConfig();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (config.llm.basicAuth?.username) {
    const credentials = btoa(`${config.llm.basicAuth.username}:${config.llm.basicAuth.password}`);
    headers["Authorization"] = `Basic ${credentials}`;
  }

  return headers;
}

/**
 * Test connection to Ollama
 */
export async function testOllamaConnection(): Promise<OllamaConnectionStatus> {
  const config = loadConfig();
  const baseUrl = config.llm.baseUrl;

  const startTime = Date.now();

  try {
    // Try to get list of models
    // FIXED: Increased timeout to 30s for CPU-based Ollama (model loading takes time)
    const response = await fetch(`${baseUrl}/api/tags`, {
      method: "GET",
      headers: getOllamaHeaders(),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      return {
        connected: false,
        error: `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    const data = await response.json();
    const models = data.models || [];

    return {
      connected: true,
      models: models.map((m: any) => ({
        name: m.name,
        size: m.size,
        digest: m.digest,
        modified_at: m.modified_at,
      })),
      latency: Date.now() - startTime,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Connection failed";
    return {
      connected: false,
      error: errorMessage.includes("timeout") ? "Connection timeout" : errorMessage,
    };
  }
}

/**
 * Chat with Ollama (non-streaming)
 */
export async function chatWithOllama(
  messages: OllamaMessage[],
  ragContext?: string
): Promise<string> {
  const config = loadConfig();
  const baseUrl = config.llm.baseUrl;
  const model = config.llm.model || "llama3.1:8b";

  // Build system prompt with RAG context
  const systemPrompt = ragContext 
    ? `${DEVOPS_SYSTEM_PROMPT}\n\n${ragContext}`
    : DEVOPS_SYSTEM_PROMPT;

  const fullMessages: OllamaMessage[] = [
    { role: "system", content: systemPrompt },
    ...messages,
  ];

  logger.debug(`[Ollama] Sending chat to ${baseUrl} with model ${model}`, { messages: messages.length });

  try {
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: getOllamaHeaders(),
      body: JSON.stringify({
        model,
        messages: fullMessages,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9,
          num_predict: 1024,
        },
      }),
      signal: AbortSignal.timeout(60000), // 60s timeout for LLM
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama error ${response.status}: ${errorText}`);
    }

    const data: OllamaResponse = await response.json();
    logger.debug(`[Ollama] Response received`, { tokens: data.eval_count });
    
    return data.message.content;
  } catch (error) {
    console.error("[Ollama] Chat error:", error);
    throw error;
  }
}

/**
 * Stream chat with Ollama
 */
export async function streamChatWithOllama(
  messages: OllamaMessage[],
  ragContext: string,
  onToken: (token: string) => void,
  onComplete: () => void
): Promise<void> {
  const config = loadConfig();
  const baseUrl = config.llm.baseUrl;
  const model = config.llm.model || "llama3.1:8b";

  const systemPrompt = ragContext 
    ? `${DEVOPS_SYSTEM_PROMPT}\n\n${ragContext}`
    : DEVOPS_SYSTEM_PROMPT;

  const fullMessages: OllamaMessage[] = [
    { role: "system", content: systemPrompt },
    ...messages,
  ];

  // Create an AbortController for timeout management
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120000); // 120s timeout for streaming

  try {
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: getOllamaHeaders(),
      body: JSON.stringify({
        model,
        messages: fullMessages,
        stream: true,
        options: {
          temperature: 0.7,
          top_p: 0.9,
          num_predict: 1024,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama error ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const data = JSON.parse(line);
          if (data.message?.content) {
            onToken(data.message.content);
          }
          if (data.done) {
            onComplete();
            return;
          }
        } catch (e) {
          // Skip malformed JSON
        }
      }
    }

    onComplete();
  } catch (error) {
    console.error("[Ollama] Stream error:", error);
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Generate DevOps response with RAG
 */
export async function generateDevOpsResponse(
  userMessage: string,
  conversationHistory: OllamaMessage[] = []
): Promise<string> {
  // Get RAG context
  const ragContext = getRAGContext(userMessage);
  
  // Build message history
  const messages: OllamaMessage[] = [
    ...conversationHistory,
    { role: "user", content: userMessage },
  ];

  try {
    const response = await chatWithOllama(messages, ragContext);
    return response;
  } catch (error) {
    console.error("[Ollama] Failed to generate response:", error);
    throw error;
  }
}

/**
 * Quick completion for simple queries
 */
export async function quickComplete(prompt: string): Promise<string> {
  const config = loadConfig();
  const baseUrl = config.llm.baseUrl;
  const model = config.llm.model || "llama3.1:8b";

  try {
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: getOllamaHeaders(),
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        options: {
          temperature: 0.3,
          num_predict: 256,
        },
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`Ollama error ${response.status}`);
    }

    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error("[Ollama] Quick complete error:", error);
    throw error;
  }
}

/**
 * Pull a model (for setup)
 */
export async function pullModel(modelName: string): Promise<boolean> {
  const config = loadConfig();
  const baseUrl = config.llm.baseUrl;

  try {
    const response = await fetch(`${baseUrl}/api/pull`, {
      method: "POST",
      headers: getOllamaHeaders(),
      body: JSON.stringify({ name: modelName }),
    });

    return response.ok;
  } catch (error) {
    console.error("[Ollama] Pull model error:", error);
    return false;
  }
}
