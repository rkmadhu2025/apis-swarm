/**
 * Streaming LLM Service
 * Token-by-token response generation for real-time conversations
 *
 * Supports:
 * - Ollama (self-hosted) with streaming API
 * - OpenAI (cloud) with streaming API
 * - Anthropic Claude (cloud) with streaming API
 *
 * Flow:
 * 1. Send prompt to LLM
 * 2. Receive tokens one-by-one as they're generated
 * 3. Buffer tokens into natural sentences
 * 4. Send complete sentences to TTS
 * 5. Continue until response complete
 */

import { logger } from "./logger";
import { loadConfig } from "./selfHostedConfig";

export interface StreamingLLMToken {
  /** Token text */
  text: string;

  /** Whether this is the final token */
  done: boolean;

  /** Token index in response */
  index: number;

  /** Timestamp when token received */
  timestamp: number;

  /** Model being used */
  model?: string;
}

export interface StreamingLLMConfig {
  /** LLM provider: 'ollama', 'openai', 'anthropic' */
  provider?: 'ollama' | 'openai' | 'anthropic';

  /** API endpoint URL */
  endpoint?: string;

  /** API key (for cloud providers) */
  apiKey?: string;

  /** Model to use */
  model?: string;

  /** Temperature (0.0 - 1.0) - higher = more creative */
  temperature?: number;

  /** System prompt */
  systemPrompt?: string;

  /** Maximum tokens to generate */
  maxTokens?: number;

  /** Context from RAG or conversation history */
  context?: string;
}

export interface StreamingLLMCallbacks {
  /** Called for each token received */
  onToken?: (token: StreamingLLMToken) => void;

  /** Called when a complete sentence is ready */
  onSentence?: (sentence: string) => void;

  /** Called when response is complete */
  onComplete?: (fullResponse: string) => void;

  /** Called on error */
  onError?: (error: Error) => void;

  /** Called when streaming starts */
  onStart?: () => void;
}

/**
 * Streaming LLM Client
 * Handles token-by-token response generation
 */
export class StreamingLLMClient {
  private config: Required<Omit<StreamingLLMConfig, 'apiKey' | 'context'>> & {
    apiKey?: string;
    context?: string;
  };
  private callbacks: StreamingLLMCallbacks;

  private abortController: AbortController | null = null;
  private isStreaming: boolean = false;
  private tokenBuffer: string = "";
  private fullResponse: string = "";
  private tokenIndex: number = 0;

  constructor(config: StreamingLLMConfig = {}, callbacks: StreamingLLMCallbacks = {}) {
    const appConfig = loadConfig();

    this.config = {
      provider: config.provider ?? 'ollama',
      endpoint: config.endpoint ?? appConfig.llm.ollamaUrl ?? 'http://localhost:11434',
      apiKey: config.apiKey,
      model: config.model ?? appConfig.llm.model ?? 'llama2',
      temperature: config.temperature ?? 0.7,
      systemPrompt: config.systemPrompt ?? 'You are a helpful DevOps AI assistant.',
      maxTokens: config.maxTokens ?? 2000,
      context: config.context,
    };

    this.callbacks = callbacks;
  }

  /**
   * Stream LLM response for a prompt
   */
  async stream(prompt: string, conversationHistory: Array<{role: string, content: string}> = []): Promise<void> {
    if (this.isStreaming) {
      throw new Error("Already streaming a response");
    }

    logger.debug("[StreamingLLM] Starting stream", {
      provider: this.config.provider,
      model: this.config.model,
      promptLength: prompt.length,
    });

    this.isStreaming = true;
    this.tokenBuffer = "";
    this.fullResponse = "";
    this.tokenIndex = 0;
    this.abortController = new AbortController();

    this.callbacks.onStart?.();

    try {
      switch (this.config.provider) {
        case 'openai':
          await this.streamOpenAI(prompt, conversationHistory);
          break;
        case 'anthropic':
          await this.streamAnthropic(prompt, conversationHistory);
          break;
        case 'ollama':
        default:
          await this.streamOllama(prompt, conversationHistory);
          break;
      }

      // Flush any remaining buffered text
      if (this.tokenBuffer.trim()) {
        this.callbacks.onSentence?.(this.tokenBuffer.trim());
      }

      this.callbacks.onComplete?.(this.fullResponse.trim());
      logger.debug("[StreamingLLM] Stream complete", {
        totalTokens: this.tokenIndex,
        responseLength: this.fullResponse.length,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        logger.debug("[StreamingLLM] Stream aborted");
      } else {
        logger.error("[StreamingLLM] Stream error", { error });
        this.callbacks.onError?.(
          error instanceof Error ? error : new Error("Streaming failed")
        );
      }
    } finally {
      this.isStreaming = false;
      this.abortController = null;
    }
  }

  /**
   * Stream from Ollama
   */
  private async streamOllama(prompt: string, conversationHistory: Array<{role: string, content: string}>): Promise<void> {
    // Build messages array
    const messages = [
      { role: 'system', content: this.config.systemPrompt },
      ...conversationHistory,
      { role: 'user', content: this.config.context ? `${this.config.context}\n\n${prompt}` : prompt },
    ];

    const response = await fetch(`${this.config.endpoint}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        stream: true,  // Enable streaming
        options: {
          temperature: this.config.temperature,
          num_predict: this.config.maxTokens,
        },
      }),
      signal: this.abortController!.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    if (!response.body) {
      throw new Error("No response body");
    }

    // Read streaming response
    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      // Decode chunk
      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim());

      for (const line of lines) {
        try {
          const data = JSON.parse(line);

          if (data.message?.content) {
            const tokenText = data.message.content;
            this.handleToken(tokenText, data.done || false);
          }
        } catch (e) {
          logger.warn("[StreamingLLM] Failed to parse Ollama chunk", { line });
        }
      }
    }
  }

  /**
   * Stream from OpenAI
   */
  private async streamOpenAI(prompt: string, conversationHistory: Array<{role: string, content: string}>): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error("OpenAI API key required");
    }

    const messages = [
      { role: 'system', content: this.config.systemPrompt },
      ...conversationHistory,
      { role: 'user', content: prompt },
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        stream: true,
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
      }),
      signal: this.abortController!.signal,
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    if (!response.body) {
      throw new Error("No response body");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim() && line.startsWith('data: '));

      for (const line of lines) {
        const data = line.replace('data: ', '');
        if (data === '[DONE]') break;

        try {
          const parsed = JSON.parse(data);
          const tokenText = parsed.choices?.[0]?.delta?.content;

          if (tokenText) {
            this.handleToken(tokenText, false);
          }
        } catch (e) {
          logger.warn("[StreamingLLM] Failed to parse OpenAI chunk");
        }
      }
    }
  }

  /**
   * Stream from Anthropic Claude
   */
  private async streamAnthropic(prompt: string, conversationHistory: Array<{role: string, content: string}>): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error("Anthropic API key required");
    }

    const messages = [
      ...conversationHistory,
      { role: 'user', content: prompt },
    ];

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        stream: true,
        system: this.config.systemPrompt,
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
      }),
      signal: this.abortController!.signal,
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status}`);
    }

    if (!response.body) {
      throw new Error("No response body");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim() && line.startsWith('data: '));

      for (const line of lines) {
        const data = line.replace('data: ', '');

        try {
          const parsed = JSON.parse(data);

          if (parsed.type === 'content_block_delta') {
            const tokenText = parsed.delta?.text;
            if (tokenText) {
              this.handleToken(tokenText, false);
            }
          }
        } catch (e) {
          logger.warn("[StreamingLLM] Failed to parse Anthropic chunk");
        }
      }
    }
  }

  /**
   * Handle incoming token
   * Buffers tokens and detects sentence boundaries
   */
  private handleToken(text: string, done: boolean): void {
    const token: StreamingLLMToken = {
      text,
      done,
      index: this.tokenIndex++,
      timestamp: Date.now(),
      model: this.config.model,
    };

    this.fullResponse += text;
    this.tokenBuffer += text;

    // Notify token callback
    this.callbacks.onToken?.(token);

    // Check for sentence boundary
    if (this.shouldFlushBuffer(text)) {
      const sentence = this.tokenBuffer.trim();
      if (sentence) {
        this.callbacks.onSentence?.(sentence);
        logger.debug("[StreamingLLM] Sentence ready", {
          length: sentence.length,
          text: sentence.substring(0, 50) + "...",
        });
      }
      this.tokenBuffer = "";
    }
  }

  /**
   * Determine if we should flush the buffer (sentence complete)
   * Detects: periods, question marks, exclamation marks, newlines
   */
  private shouldFlushBuffer(text: string): boolean {
    // Sentence-ending punctuation
    if (/[.!?]\s*$/.test(this.tokenBuffer)) {
      return true;
    }

    // Newline (for code blocks or lists)
    if (text === '\n' && this.tokenBuffer.trim().length > 20) {
      return true;
    }

    // Comma after long phrase (for natural pauses)
    if (text === ',' && this.tokenBuffer.length > 50) {
      return true;
    }

    // Buffer getting too long (force flush)
    if (this.tokenBuffer.length > 150) {
      return true;
    }

    return false;
  }

  /**
   * Stop streaming (abort current request)
   */
  stop(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.isStreaming = false;
    logger.debug("[StreamingLLM] Stream stopped");
  }

  /**
   * Check if currently streaming
   */
  isActive(): boolean {
    return this.isStreaming;
  }

  /**
   * Get full response so far
   */
  getResponse(): string {
    return this.fullResponse;
  }

  /**
   * Clear response
   */
  clear(): void {
    this.fullResponse = "";
    this.tokenBuffer = "";
    this.tokenIndex = 0;
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<StreamingLLMConfig>): void {
    if (config.model !== undefined) {
      this.config.model = config.model;
    }
    if (config.temperature !== undefined) {
      this.config.temperature = config.temperature;
    }
    if (config.systemPrompt !== undefined) {
      this.config.systemPrompt = config.systemPrompt;
    }
    if (config.maxTokens !== undefined) {
      this.config.maxTokens = config.maxTokens;
    }
    if (config.context !== undefined) {
      this.config.context = config.context;
    }
    logger.debug("[StreamingLLM] Configuration updated", this.config);
  }
}

/**
 * Sentence buffer utility
 * Accumulates tokens and detects natural sentence boundaries
 */
export class SentenceBuffer {
  private buffer: string = "";
  private onSentence: (sentence: string) => void;

  constructor(onSentence: (sentence: string) => void) {
    this.onSentence = onSentence;
  }

  /**
   * Add text to buffer
   */
  add(text: string): void {
    this.buffer += text;

    // Check for sentence endings
    const sentences = this.extractSentences();
    for (const sentence of sentences) {
      this.onSentence(sentence);
    }
  }

  /**
   * Extract complete sentences from buffer
   */
  private extractSentences(): string[] {
    const sentences: string[] = [];

    // Match sentences ending with . ! ? followed by space or end
    const regex = /([^.!?]+[.!?])\s+/g;
    let match;

    while ((match = regex.exec(this.buffer)) !== null) {
      sentences.push(match[1].trim());
    }

    if (sentences.length > 0) {
      // Remove extracted sentences from buffer
      this.buffer = this.buffer.substring(this.buffer.lastIndexOf(sentences[sentences.length - 1]) + sentences[sentences.length - 1].length).trim();
    }

    return sentences;
  }

  /**
   * Flush remaining buffer
   */
  flush(): void {
    if (this.buffer.trim()) {
      this.onSentence(this.buffer.trim());
      this.buffer = "";
    }
  }

  /**
   * Clear buffer
   */
  clear(): void {
    this.buffer = "";
  }

  /**
   * Get current buffer
   */
  getBuffer(): string {
    return this.buffer;
  }
}

/**
 * Singleton instance
 */
let llmInstance: StreamingLLMClient | null = null;

/**
 * Get or create streaming LLM singleton
 */
export function getStreamingLLM(
  config?: StreamingLLMConfig,
  callbacks?: StreamingLLMCallbacks
): StreamingLLMClient {
  if (!llmInstance || config || callbacks) {
    llmInstance = new StreamingLLMClient(config, callbacks);
  }
  return llmInstance;
}

/**
 * Destroy streaming LLM singleton
 */
export function destroyStreamingLLM(): void {
  if (llmInstance) {
    if (llmInstance.isActive()) {
      llmInstance.stop();
    }
    llmInstance = null;
  }
}
