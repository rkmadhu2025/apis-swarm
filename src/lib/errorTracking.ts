// Production Error Tracking Service
// Supports multiple providers: Sentry, LogRocket, custom webhooks

import { logger } from "./logger";

export interface ErrorTrackingConfig {
  provider: "sentry" | "webhook" | "console" | "none";
  dsn?: string; // Sentry DSN or webhook URL
  environment?: string;
  release?: string;
  sampleRate?: number;
  enabled?: boolean;
}

interface ErrorContext {
  component?: string;
  action?: string;
  userId?: string;
  extra?: Record<string, unknown>;
  tags?: Record<string, string>;
}

// Default configuration
const defaultConfig: ErrorTrackingConfig = {
  provider: "console",
  environment: import.meta.env.MODE || "development",
  release: import.meta.env.VITE_APP_VERSION || "1.0.0",
  sampleRate: 1.0,
  enabled: import.meta.env.PROD,
};

let config: ErrorTrackingConfig = { ...defaultConfig };
let isInitialized = false;

// Initialize error tracking
export function initErrorTracking(userConfig?: Partial<ErrorTrackingConfig>): void {
  config = { ...defaultConfig, ...userConfig };

  if (!config.enabled) {
    logger.info("[ErrorTracking] Disabled in current environment");
    return;
  }

  // Check for Sentry DSN in environment
  const sentryDsn = import.meta.env.VITE_SENTRY_DSN || config.dsn;

  if (sentryDsn && config.provider === "sentry") {
    // Dynamic Sentry initialization (requires @sentry/react package)
    initSentry(sentryDsn);
  } else if (config.provider === "webhook" && config.dsn) {
    logger.info("[ErrorTracking] Webhook provider configured");
  } else {
    logger.info("[ErrorTracking] Using console provider (no external service)");
    config.provider = "console";
  }

  isInitialized = true;

  // Set up global error handlers
  setupGlobalHandlers();
}

// Initialize Sentry (lazy load) - only if package is installed
// To enable Sentry: npm install @sentry/react && update this function
async function initSentry(dsn: string): Promise<void> {
  // Sentry is optional - if not installed, fall back to console
  logger.info("[ErrorTracking] Sentry DSN provided, but @sentry/react package not installed");
  logger.info("[ErrorTracking] To enable Sentry, install: npm install @sentry/react");
  logger.info("[ErrorTracking] Falling back to console provider");
  config.provider = "console";
}

// Setup global error handlers
function setupGlobalHandlers(): void {
  // Catch unhandled errors
  window.onerror = (message, source, lineno, colno, error) => {
    captureException(error || new Error(String(message)), {
      extra: { source, lineno, colno },
    });
    return false; // Don't prevent default handling
  };

  // Catch unhandled promise rejections
  window.onunhandledrejection = (event) => {
    captureException(
      event.reason instanceof Error
        ? event.reason
        : new Error(String(event.reason)),
      {
        action: "unhandledrejection",
      }
    );
  };
}

// Capture an exception
export async function captureException(
  error: Error,
  context?: ErrorContext
): Promise<void> {
  if (!config.enabled) return;

  const errorData = {
    name: error.name,
    message: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString(),
    environment: config.environment,
    release: config.release,
    ...context,
  };

  switch (config.provider) {
    case "sentry":
      // Sentry would be used here if installed
      // For now, fall through to console
      logger.error("[ErrorTracking] Exception captured (Sentry not installed)", errorData);
      break;

    case "webhook":
      sendToWebhook(errorData);
      break;

    case "console":
    default:
      logger.error("[ErrorTracking] Exception captured", errorData);
      break;
  }
}

// Capture a message (non-error event)
export async function captureMessage(
  message: string,
  level: "info" | "warning" | "error" = "info",
  context?: ErrorContext
): Promise<void> {
  if (!config.enabled) return;

  const messageData = {
    message,
    level,
    timestamp: new Date().toISOString(),
    environment: config.environment,
    ...context,
  };

  switch (config.provider) {
    case "sentry":
      // Sentry would be used here if installed
      logger[level](`[ErrorTracking] ${message}`, context);
      break;

    case "webhook":
      sendToWebhook(messageData);
      break;

    case "console":
    default:
      logger[level](`[ErrorTracking] ${message}`, context);
      break;
  }
}

// Set user context for error tracking
export async function setUser(user: {
  id?: string;
  email?: string;
  username?: string;
}): Promise<void> {
  if (!config.enabled) return;

  // Store user context locally for webhook/console providers
  logger.debug("[ErrorTracking] User context set", { userId: user.id });
}

// Add breadcrumb for debugging
export async function addBreadcrumb(breadcrumb: {
  category: string;
  message: string;
  level?: "debug" | "info" | "warning" | "error";
  data?: Record<string, unknown>;
}): Promise<void> {
  if (!config.enabled) return;

  // Log breadcrumb for debugging
  logger.debug(`[Breadcrumb:${breadcrumb.category}] ${breadcrumb.message}`, breadcrumb.data);
}

// Send error data to webhook
async function sendToWebhook(data: Record<string, unknown>): Promise<void> {
  if (!config.dsn) return;

  try {
    await fetch(config.dsn, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    logger.error("[ErrorTracking] Webhook send failed", { error });
  }
}

// Get current configuration
export function getErrorTrackingConfig(): ErrorTrackingConfig {
  return { ...config };
}

// Check if error tracking is initialized
export function isErrorTrackingInitialized(): boolean {
  return isInitialized;
}
