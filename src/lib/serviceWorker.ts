// Service Worker Registration and Management

import { logger } from "./logger";

interface ServiceWorkerConfig {
  onSuccess?: (registration: ServiceWorkerRegistration) => void;
  onUpdate?: (registration: ServiceWorkerRegistration) => void;
  onOffline?: () => void;
  onOnline?: () => void;
}

// Check if service workers are supported
export function isServiceWorkerSupported(): boolean {
  return "serviceWorker" in navigator;
}

// Register the service worker
export async function registerServiceWorker(
  config?: ServiceWorkerConfig
): Promise<ServiceWorkerRegistration | null> {
  if (!isServiceWorkerSupported()) {
    logger.warn("[SW] Service workers not supported in this browser - app will work without offline support");
    // Still setup network handlers for online/offline detection
    setupNetworkHandlers(config);
    return null;
  }

  // Only register in production
  if (import.meta.env.DEV) {
    logger.info("[SW] Skipping service worker registration in development");
    setupNetworkHandlers(config);
    return null;
  }

  try {
    // Check if service worker file exists before registering
    const swUrl = "/sw.js";

    // Pre-flight check: verify SW file is accessible
    try {
      const swCheck = await fetch(swUrl, { method: "HEAD" });
      if (!swCheck.ok) {
        logger.warn(`[SW] Service worker file not found at ${swUrl} - continuing without offline support`);
        setupNetworkHandlers(config);
        return null;
      }
    } catch (fetchError) {
      logger.warn("[SW] Cannot verify service worker file - will attempt registration anyway");
    }

    const registration = await navigator.serviceWorker.register(swUrl, {
      scope: "/",
      updateViaCache: "none", // Always check for updates
    });

    logger.info("[SW] Service worker registered successfully", {
      scope: registration.scope,
      active: !!registration.active
    });

    // Handle updates
    registration.onupdatefound = () => {
      const installingWorker = registration.installing;
      if (!installingWorker) return;

      installingWorker.onstatechange = () => {
        if (installingWorker.state === "installed") {
          if (navigator.serviceWorker.controller) {
            // New update available
            logger.info("[SW] New content available; please refresh.");
            config?.onUpdate?.(registration);
          } else {
            // Content cached for offline use
            logger.info("[SW] Content cached for offline use.");
            config?.onSuccess?.(registration);
          }
        } else if (installingWorker.state === "redundant") {
          logger.warn("[SW] Service worker became redundant");
        }
      };
    };

    // Setup online/offline handlers
    setupNetworkHandlers(config);

    return registration;
  } catch (error) {
    // Graceful degradation: log error but don't crash the app
    const errorMsg = error instanceof Error ? error.message : "Unknown error";
    logger.error("[SW] Service worker registration failed - app will work without offline support:", { error: errorMsg });

    // Provide specific guidance based on error type
    if (errorMsg.includes("scope")) {
      logger.error("[SW] Scope error - ensure service worker is served from root");
    } else if (errorMsg.includes("MIME")) {
      logger.error("[SW] MIME type error - ensure SW is served as application/javascript");
    } else if (errorMsg.includes("https") || errorMsg.includes("secure")) {
      logger.error("[SW] HTTPS required - service workers only work on HTTPS or localhost");
    } else if (errorMsg.includes("Script")) {
      logger.error("[SW] SW script error - check /sw.js file syntax");
    }

    // Still setup network handlers for online/offline detection
    setupNetworkHandlers(config);

    return null;
  }
}

// Unregister service worker
export async function unregisterServiceWorker(): Promise<boolean> {
  if (!isServiceWorkerSupported()) {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const success = await registration.unregister();
    logger.info("[SW] Service worker unregistered:", { success });
    return success;
  } catch (error) {
    logger.error("[SW] Service worker unregistration failed:", { error });
    return false;
  }
}

// Check for service worker updates
export async function checkForUpdates(): Promise<void> {
  if (!isServiceWorkerSupported()) return;

  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
    logger.info("[SW] Checked for service worker updates");
  } catch (error) {
    logger.error("[SW] Failed to check for updates:", { error });
  }
}

// Skip waiting and activate new service worker
export async function skipWaiting(): Promise<void> {
  if (!isServiceWorkerSupported()) return;

  const registration = await navigator.serviceWorker.ready;

  if (registration.waiting) {
    registration.waiting.postMessage({ type: "SKIP_WAITING" });
  }
}

// Setup network status handlers
function setupNetworkHandlers(config?: ServiceWorkerConfig): void {
  window.addEventListener("online", () => {
    logger.info("[SW] Back online");
    config?.onOnline?.();
  });

  window.addEventListener("offline", () => {
    logger.warn("[SW] Gone offline");
    config?.onOffline?.();
  });
}

// Get current network status
export function isOnline(): boolean {
  return navigator.onLine;
}

// Request notification permission
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!("Notification" in window)) {
    logger.warn("[SW] Notifications not supported");
    return "denied";
  }

  if (Notification.permission === "granted") {
    return "granted";
  }

  const permission = await Notification.requestPermission();
  logger.info("[SW] Notification permission:", { permission });
  return permission;
}

// Subscribe to push notifications
export async function subscribeToPush(
  vapidPublicKey?: string
): Promise<PushSubscription | null> {
  if (!isServiceWorkerSupported() || !vapidPublicKey) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.ready;

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });

    logger.info("[SW] Push subscription created");
    return subscription;
  } catch (error) {
    logger.error("[SW] Push subscription failed:", { error });
    return null;
  }
}

// Convert VAPID key to Uint8Array
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

// Clear all caches
export async function clearCaches(): Promise<void> {
  if (!("caches" in window)) return;

  try {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map((name) => caches.delete(name)));
    logger.info("[SW] All caches cleared");
  } catch (error) {
    logger.error("[SW] Failed to clear caches:", { error });
  }
}
