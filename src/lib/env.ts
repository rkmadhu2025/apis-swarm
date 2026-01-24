import { z } from "zod";

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url("Invalid Supabase URL"),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1, "Supabase publishable key is required"),
  VITE_SUPABASE_PROJECT_ID: z.string().min(1, "Supabase project ID is required"),
  VITE_LIVEKIT_WS_URL: z.string().url("Invalid LiveKit WebSocket URL").optional(),
  VITE_LIVEKIT_API_KEY: z.string().optional(),
  VITE_LIVEKIT_API_SECRET: z.string().optional(),
  VITE_N8N_BASE_URL: z.string().url("Invalid n8n Base URL").optional(),
  VITE_N8N_API_TOKEN: z.string().optional(),
  VITE_OLLAMA_URL: z.string().url("Invalid Ollama URL").optional(),
  VITE_PROMETHEUS_URL: z.string().url("Invalid Prometheus URL").optional(),
  VITE_GRAFANA_URL: z.string().url("Invalid Grafana URL").optional(),
  VITE_STACKSTORM_URL: z.string().url("Invalid StackStorm URL").optional(),
  VITE_ELEVENLABS_API_KEY: z.string().optional(),
  VITE_ELEVENLABS_VOICE_ID: z.string().optional(),
  VITE_INCIDENT_PLATFORM_URL: z.string().url("Invalid Incident Platform URL").optional(),
  // Error tracking & monitoring
  VITE_SENTRY_DSN: z.string().url("Invalid Sentry DSN").optional(),
  VITE_APP_VERSION: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(): Env {
  try {
    return envSchema.parse({
      VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
      VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      VITE_SUPABASE_PROJECT_ID: import.meta.env.VITE_SUPABASE_PROJECT_ID,
      VITE_LIVEKIT_WS_URL: import.meta.env.VITE_LIVEKIT_WS_URL,
      VITE_LIVEKIT_API_KEY: import.meta.env.VITE_LIVEKIT_API_KEY,
      VITE_LIVEKIT_API_SECRET: import.meta.env.VITE_LIVEKIT_API_SECRET,
      VITE_N8N_BASE_URL: import.meta.env.VITE_N8N_BASE_URL,
      VITE_N8N_API_TOKEN: import.meta.env.VITE_N8N_API_TOKEN,
      VITE_OLLAMA_URL: import.meta.env.VITE_OLLAMA_URL,
      VITE_PROMETHEUS_URL: import.meta.env.VITE_PROMETHEUS_URL,
      VITE_GRAFANA_URL: import.meta.env.VITE_GRAFANA_URL,
      VITE_STACKSTORM_URL: import.meta.env.VITE_STACKSTORM_URL,
      VITE_ELEVENLABS_API_KEY: import.meta.env.VITE_ELEVENLABS_API_KEY,
      VITE_ELEVENLABS_VOICE_ID: import.meta.env.VITE_ELEVENLABS_VOICE_ID,
      VITE_INCIDENT_PLATFORM_URL: import.meta.env.VITE_INCIDENT_PLATFORM_URL,
      VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN,
      VITE_APP_VERSION: import.meta.env.VITE_APP_VERSION,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.errors.map(e => `  ❌ ${e.path.join(".")}: ${e.message}`);
      console.error("🔴 Environment validation failed:");
      messages.forEach(msg => console.error(msg));
      
      throw new Error(
        "Missing or invalid environment variables.\n\n" +
        "Please check your .env file:\n" +
        messages.join("\n") + "\n\n" +
        "💡 Copy .env.example to .env and fill in the required values."
      );
    }
    throw error;
  }
}

export function getEnv(): Env {
  return {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_SUPABASE_PROJECT_ID: import.meta.env.VITE_SUPABASE_PROJECT_ID,
    VITE_LIVEKIT_WS_URL: import.meta.env.VITE_LIVEKIT_WS_URL,
    VITE_LIVEKIT_API_KEY: import.meta.env.VITE_LIVEKIT_API_KEY,
    VITE_LIVEKIT_API_SECRET: import.meta.env.VITE_LIVEKIT_API_SECRET,
    VITE_N8N_BASE_URL: import.meta.env.VITE_N8N_BASE_URL,
    VITE_N8N_API_TOKEN: import.meta.env.VITE_N8N_API_TOKEN,
    VITE_OLLAMA_URL: import.meta.env.VITE_OLLAMA_URL,
    VITE_PROMETHEUS_URL: import.meta.env.VITE_PROMETHEUS_URL,
    VITE_GRAFANA_URL: import.meta.env.VITE_GRAFANA_URL,
    VITE_STACKSTORM_URL: import.meta.env.VITE_STACKSTORM_URL,
    VITE_ELEVENLABS_API_KEY: import.meta.env.VITE_ELEVENLABS_API_KEY,
    VITE_ELEVENLABS_VOICE_ID: import.meta.env.VITE_ELEVENLABS_VOICE_ID,
    VITE_INCIDENT_PLATFORM_URL: import.meta.env.VITE_INCIDENT_PLATFORM_URL,
    VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN,
    VITE_APP_VERSION: import.meta.env.VITE_APP_VERSION,
  };
}
