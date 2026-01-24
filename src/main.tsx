import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { validateEnv } from "./lib/env";
import { initPerformanceMonitoring } from "./lib/performance";
import { initErrorTracking, captureException } from "./lib/errorTracking";
import { registerServiceWorker } from "./lib/serviceWorker";
import { logger } from "./lib/logger";
import { toast } from "sonner";

// Initialize performance monitoring
initPerformanceMonitoring();

// Initialize error tracking (Sentry or webhook-based)
initErrorTracking({
  provider: import.meta.env.VITE_SENTRY_DSN ? "sentry" : "console",
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  release: import.meta.env.VITE_APP_VERSION || "1.0.0",
  enabled: import.meta.env.PROD,
});

// Register service worker for offline support (production only)
// Wrapped in try-catch for defense in depth (registerServiceWorker should handle errors internally)
try {
  registerServiceWorker({
    onSuccess: () => {
      logger.info("App ready for offline use");
    },
    onUpdate: () => {
      logger.info("New version available");
      // Show update notification to user
      if (typeof toast !== "undefined") {
        toast.info("Update available", {
          description: "A new version is available. Refresh to update.",
          action: {
            label: "Refresh",
            onClick: () => window.location.reload(),
          },
          duration: 10000,
        });
      }
    },
    onOffline: () => {
      logger.warn("App is offline");
      if (typeof toast !== "undefined") {
        toast.warning("You're offline", {
          description: "Some features may be limited.",
        });
      }
    },
    onOnline: () => {
      logger.info("App is back online");
      if (typeof toast !== "undefined") {
        toast.success("Back online", {
          description: "Connection restored.",
        });
      }
    },
  }).catch((error) => {
    // Additional safety net
    logger.error("[Init] Service worker registration failed", { error });
  });
} catch (error) {
  // Outermost safety net - should never reach here
  logger.error("[Init] Unexpected service worker error", { error });
}

// Catch unhandled promise rejections (now handled by errorTracking but keep for logging)
window.onunhandledrejection = (event) => {
  logger.error("Unhandled Promise Rejection", {
    reason: event.reason,
    promise: event.promise,
  });

  // Also capture in error tracking
  captureException(
    event.reason instanceof Error
      ? event.reason
      : new Error(String(event.reason)),
    { action: "unhandledrejection" }
  );
};

// Validate environment variables before rendering
console.log("🚀 Starting environment validation...");
try {
  validateEnv();
  console.log("✅ Environment validation successful.");
} catch (error) {
  console.error("❌ Environment validation failed:", error);
  const errorMessage = error instanceof Error ? error.message : "Unknown error";
  document.body.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #0a0a0a; color: #fff; font-family: system-ui; padding: 2rem;">
      <div style="max-width: 700px; width: 100%; padding: 2rem; background: rgba(255,255,255,0.05); border-radius: 1rem; border: 1px solid rgba(255,255,255,0.1);">
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem;">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <h1 style="color: #ef4444; margin: 0; font-size: 1.5rem; font-weight: bold;">Configuration Error</h1>
        </div>
        <pre style="white-space: pre-wrap; color: #a1a1aa; margin-bottom: 1.5rem; line-height: 1.6;">${errorMessage}</pre>
        <div style="background: rgba(0,0,0,0.3); padding: 1rem; border-radius: 0.5rem; border-left: 3px solid #3b82f6;">
          <p style="margin: 0 0 0.5rem 0; color: #60a5fa; font-weight: 600;">Quick Fix:</p>
          <pre style="margin: 0; font-size: 0.875rem; color: #d1d5db;">cp .env.example .env
# Then edit .env with your values</pre>
        </div>
      </div>
    </div>
  `;
  throw error;
}

console.log("🎨 Attempting to render React application...");
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
