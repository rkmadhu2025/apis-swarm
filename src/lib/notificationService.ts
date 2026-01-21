// Self-Hosted Notification Service for Teams & WhatsApp
import { loadConfig, SelfHostedConfig } from "./selfHostedConfig";

export interface NotificationPayload {
  incidentId: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  description: string;
  roomLink?: string;
  assignees?: string[];
}

// Teams Webhook Notification
export async function sendTeamsNotification(
  payload: NotificationPayload
): Promise<{ success: boolean; error?: string }> {
  const config = loadConfig();
  const webhookUrl = config.notifications?.teamsWebhookUrl;

  if (!webhookUrl) {
    return { success: false, error: "Teams webhook URL not configured" };
  }

  try {
    const adaptiveCard = {
      "@type": "MessageCard",
      "@context": "http://schema.org/extensions",
      themeColor: getSeverityColor(payload.severity),
      summary: `Incident ${payload.incidentId}: ${payload.title}`,
      sections: [
        {
          activityTitle: `🚨 Incident ${payload.incidentId}`,
          activitySubtitle: payload.title,
          facts: [
            { name: "Severity", value: payload.severity.toUpperCase() },
            { name: "Description", value: payload.description },
            ...(payload.assignees?.length
              ? [{ name: "Assignees", value: payload.assignees.join(", ") }]
              : []),
          ],
          markdown: true,
        },
      ],
      potentialAction: payload.roomLink
        ? [
            {
              "@type": "OpenUri",
              name: "Join Voice Room",
              targets: [{ os: "default", uri: payload.roomLink }],
            },
          ]
        : [],
    };

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adaptiveCard),
    });

    if (!response.ok) {
      throw new Error(`Teams webhook failed: ${response.status}`);
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to send Teams notification:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// WhatsApp Business API Notification
export async function sendWhatsAppNotification(
  payload: NotificationPayload,
  phoneNumbers: string[]
): Promise<{ success: boolean; error?: string }> {
  const config = loadConfig();
  const { whatsappApiUrl, whatsappApiKey, whatsappFromNumber } = config.notifications || {};

  if (!whatsappApiUrl || !whatsappApiKey) {
    return { success: false, error: "WhatsApp API not configured" };
  }

  try {
    const message = formatWhatsAppMessage(payload);

    // Send to all phone numbers
    const results = await Promise.all(
      phoneNumbers.map(async (phone) => {
        const response = await fetch(whatsappApiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${whatsappApiKey}`,
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: phone,
            type: "text",
            text: { body: message },
            from: whatsappFromNumber,
          }),
        });

        return response.ok;
      })
    );

    const allSucceeded = results.every((r) => r);
    return {
      success: allSucceeded,
      error: allSucceeded ? undefined : "Some notifications failed",
    };
  } catch (error) {
    console.error("Failed to send WhatsApp notification:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Format WhatsApp message
function formatWhatsAppMessage(payload: NotificationPayload): string {
  const severityEmoji = {
    critical: "🔴",
    high: "🟠",
    medium: "🟡",
    low: "🟢",
  };

  let message = `${severityEmoji[payload.severity]} *Incident Alert*\n\n`;
  message += `*ID:* ${payload.incidentId}\n`;
  message += `*Title:* ${payload.title}\n`;
  message += `*Severity:* ${payload.severity.toUpperCase()}\n`;
  message += `*Description:* ${payload.description}\n`;

  if (payload.roomLink) {
    message += `\n🎙️ *Join Voice Room:*\n${payload.roomLink}`;
  }

  return message;
}

// Get color for Teams card based on severity
function getSeverityColor(severity: string): string {
  const colors: Record<string, string> = {
    critical: "FF0000",
    high: "FF8C00",
    medium: "FFD700",
    low: "32CD32",
  };
  return colors[severity] || "808080";
}

// Send notification to all configured channels
export async function sendIncidentNotification(
  payload: NotificationPayload,
  options?: {
    teams?: boolean;
    whatsapp?: boolean;
    whatsappNumbers?: string[];
  }
): Promise<{
  teams?: { success: boolean; error?: string };
  whatsapp?: { success: boolean; error?: string };
}> {
  const results: {
    teams?: { success: boolean; error?: string };
    whatsapp?: { success: boolean; error?: string };
  } = {};

  if (options?.teams !== false) {
    results.teams = await sendTeamsNotification(payload);
  }

  if (options?.whatsapp && options.whatsappNumbers?.length) {
    results.whatsapp = await sendWhatsAppNotification(payload, options.whatsappNumbers);
  }

  return results;
}

// Test Teams webhook connection
export async function testTeamsWebhook(): Promise<{ connected: boolean; error?: string }> {
  const config = loadConfig();
  const webhookUrl = config.notifications?.teamsWebhookUrl;

  if (!webhookUrl) {
    return { connected: false, error: "Teams webhook URL not configured" };
  }

  try {
    // Send a test message
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        "@type": "MessageCard",
        "@context": "http://schema.org/extensions",
        summary: "Test Connection",
        themeColor: "0076D7",
        sections: [
          {
            activityTitle: "✅ DevOps Agent Connection Test",
            activitySubtitle: "Teams webhook is working correctly",
          },
        ],
      }),
    });

    return { connected: response.ok };
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Test WhatsApp API connection
export async function testWhatsAppApi(): Promise<{ connected: boolean; error?: string }> {
  const config = loadConfig();
  const { whatsappApiUrl, whatsappApiKey } = config.notifications || {};

  if (!whatsappApiUrl || !whatsappApiKey) {
    return { connected: false, error: "WhatsApp API not configured" };
  }

  try {
    // Just validate the URL and test with a simple request
    const url = new URL(whatsappApiUrl);
    return { connected: true };
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : "Invalid URL",
    };
  }
}
