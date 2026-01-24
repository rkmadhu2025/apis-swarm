import { loadConfig } from "./selfHostedConfig";
import { logger } from "./logger";

export interface Incident {
  id?: string;
  title: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  source: string;
  status?: "open" | "investigating" | "resolved" | "closed";
  assignee?: string;
  labels?: Record<string, string>;
  timestamp?: string;
}

export interface IncidentResponse {
  success: boolean;
  data?: {
    id: string;
    url: string;
  };
  error?: string;
}

/**
 * Create an incident in the existing incident management platform
 */
export async function createIncident(incident: Incident): Promise<IncidentResponse> {
  const incidentPlatformUrl = import.meta.env.VITE_INCIDENT_PLATFORM_URL;

  if (!incidentPlatformUrl) {
    logger.warn("Incident platform URL not configured");
    return {
      success: false,
      error: "Incident platform not configured",
    };
  }

  try {
    const response = await fetch(`${incidentPlatformUrl}/api/incidents`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: incident.title,
        description: incident.description,
        severity: incident.severity,
        source: incident.source,
        status: incident.status || "open",
        assignee: incident.assignee,
        labels: incident.labels,
        timestamp: incident.timestamp || new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    logger.info("Incident created successfully", {
      incidentId: data.id,
      title: incident.title,
    });

    return {
      success: true,
      data: {
        id: data.id || data.data?.id,
        url: `${incidentPlatformUrl}/incidents/${data.id || data.data?.id}`,
      },
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to create incident", { error: errorMessage });

    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Get incident details from the platform
 */
export async function getIncident(incidentId: string): Promise<Incident | null> {
  const incidentPlatformUrl = import.meta.env.VITE_INCIDENT_PLATFORM_URL;

  if (!incidentPlatformUrl) {
    return null;
  }

  try {
    const response = await fetch(`${incidentPlatformUrl}/api/incidents/${incidentId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return data.data || data;
  } catch (error) {
    logger.error("Failed to fetch incident", { incidentId, error });
    return null;
  }
}

/**
 * Update incident status
 */
export async function updateIncidentStatus(
  incidentId: string,
  status: Incident["status"]
): Promise<boolean> {
  const incidentPlatformUrl = import.meta.env.VITE_INCIDENT_PLATFORM_URL;

  if (!incidentPlatformUrl) {
    return false;
  }

  try {
    const response = await fetch(`${incidentPlatformUrl}/api/incidents/${incidentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
      signal: AbortSignal.timeout(5000),
    });

    return response.ok;
  } catch (error) {
    logger.error("Failed to update incident status", { incidentId, status, error });
    return false;
  }
}

/**
 * Test connection to incident platform
 */
export async function testIncidentPlatformConnection(): Promise<{
  connected: boolean;
  error?: string;
}> {
  const incidentPlatformUrl = import.meta.env.VITE_INCIDENT_PLATFORM_URL;

  if (!incidentPlatformUrl) {
    return {
      connected: false,
      error: "Incident platform URL not configured",
    };
  }

  try {
    const response = await fetch(`${incidentPlatformUrl}/api/health`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });

    return {
      connected: response.ok,
      error: response.ok ? undefined : `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : "Connection failed",
    };
  }
}
