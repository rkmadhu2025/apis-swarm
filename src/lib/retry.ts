import { logger } from "./logger";

interface RetryConfig {
  maxAttempts: number;
  delayMs: number;
  backoff: "linear" | "exponential";
  retryableStatuses?: number[];
  onRetry?: (attempt: number, error: Error) => void;
}

const DEFAULT_CONFIG: RetryConfig = {
  maxAttempts: 3,
  delayMs: 1000,
  backoff: "exponential",
  retryableStatuses: [408, 429, 500, 502, 503, 504],
};

export async function withRetry<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  let lastError: Error;

  for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Don't retry on last attempt
      if (attempt === finalConfig.maxAttempts) {
        logger.error(`All ${finalConfig.maxAttempts} retry attempts failed`, lastError);
        break;
      }

      // Check if error is retryable
      if (error instanceof Response) {
        if (!finalConfig.retryableStatuses?.includes(error.status)) {
          logger.warn(`Non-retryable status ${error.status}, not retrying`);
          throw error;
        }
      }

      // Calculate delay
      const delay =
        finalConfig.backoff === "exponential"
          ? finalConfig.delayMs * Math.pow(2, attempt - 1)
          : finalConfig.delayMs * attempt;

      logger.warn(`Retry attempt ${attempt}/${finalConfig.maxAttempts} after ${delay}ms`, {
        error: lastError.message,
      });

      // Call retry callback
      finalConfig.onRetry?.(attempt, lastError);

      // Wait before retry
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}

// Specialized retry for fetch requests
export async function fetchWithRetry(
  url: string,
  options?: RequestInit,
  retryConfig?: Partial<RetryConfig>
): Promise<Response> {
  return withRetry(
    async () => {
      const response = await fetch(url, options);
      
      if (!response.ok) {
        throw response;
      }
      
      return response;
    },
    retryConfig
  );
}
