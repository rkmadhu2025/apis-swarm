// Self-Hosted Platform Configuration

export interface SelfHostedConfig {
  // n8n Configuration
  n8n: {
    baseUrl: string;
    webhookPath: string;
    apiKey?: string;
    authType: "none" | "apikey" | "basic";
    basicAuth?: {
      username: string;
      password: string;
    };
  };
  
  // LLM Configuration (self-hosted)
  llm: {
    provider: "ollama" | "vllm" | "localai" | "openai-compatible";
    baseUrl: string;
    model: string;
    apiKey?: string;
    basicAuth?: {
      username: string;
      password: string;
    };
  };
  
  // STT/TTS Configuration
  speech: {
    sttProvider: "whisper-local" | "whisper-api" | "deepgram" | "azure";
    sttUrl?: string;
    ttsProvider: "piper" | "coqui" | "elevenlabs" | "cartesia";
    ttsUrl?: string;
  };
  
  // LiveKit Configuration
  livekit: {
    wsUrl: string;
    apiKey: string;
    apiSecret?: string;
  };
  
  // Prometheus/Monitoring
  monitoring: {
    prometheusUrl: string;
    alertmanagerUrl: string;
    grafanaUrl: string;
  };
  
  // StackStorm Configuration
  stackstorm: {
    apiUrl: string;
    apiKey?: string;
    enabled: boolean;
  };
  
  // Database (local)
  database: {
    type: "sqlite" | "postgres" | "mysql";
    connectionString: string;
  };
  
  // Notifications Configuration (Teams, WhatsApp)
  notifications: {
    teamsWebhookUrl?: string;
    whatsappApiUrl?: string;
    whatsappApiKey?: string;
    whatsappFromNumber?: string;
  };
}

// Default configuration for on-prem deployment
export const DEFAULT_CONFIG: SelfHostedConfig = {
  n8n: {
    baseUrl: import.meta.env.VITE_N8N_BASE_URL || "http://localhost:5678",
    webhookPath: "/webhook",
    authType: import.meta.env.VITE_N8N_API_TOKEN ? "apikey" : "none",
    apiKey: import.meta.env.VITE_N8N_API_TOKEN,
  },
  llm: {
    provider: "ollama",
    // Use proxy path in production to avoid CORS, direct URL in dev
    baseUrl: import.meta.env.PROD ? "/api/ollama" : (import.meta.env.VITE_OLLAMA_URL || "http://localhost:11434"),
    model: import.meta.env.VITE_OLLAMA_MODEL || "llama3.1:8b",
    basicAuth: import.meta.env.VITE_OLLAMA_USERNAME ? {
      username: import.meta.env.VITE_OLLAMA_USERNAME,
      password: import.meta.env.VITE_OLLAMA_PASSWORD || "",
    } : undefined,
  },
  speech: {
    sttProvider: "whisper-local",
    // Use proxy path in production to avoid CORS
    sttUrl: import.meta.env.PROD ? "/api/whisper" : (import.meta.env.VITE_STT_URL || "http://localhost:9000"),
    // FIXED: Use ElevenLabs as primary TTS provider (Piper TTS not deployed)
    ttsProvider: import.meta.env.PROD ? "elevenlabs" : ((import.meta.env.VITE_TTS_PROVIDER as "piper" | "elevenlabs") || "piper"),
    // In production: undefined (will use ElevenLabs cloud), in dev: use Piper local
    ttsUrl: import.meta.env.PROD ? undefined : (import.meta.env.VITE_TTS_URL || "http://localhost:5500"),
  },
  livekit: {
    wsUrl: import.meta.env.VITE_LIVEKIT_WS_URL || "wss://livekit.example.com",
    apiKey: import.meta.env.VITE_LIVEKIT_API_KEY || "",
    apiSecret: import.meta.env.VITE_LIVEKIT_API_SECRET || "",
  },
  monitoring: {
    prometheusUrl: import.meta.env.VITE_PROMETHEUS_URL || "http://prometheus:9090",
    alertmanagerUrl: "http://alertmanager:9093",
    grafanaUrl: import.meta.env.VITE_GRAFANA_URL || "http://grafana:3000",
  },
  stackstorm: {
    apiUrl: import.meta.env.VITE_STACKSTORM_URL || "http://localhost:9101",
    enabled: !!import.meta.env.VITE_STACKSTORM_URL,
  },
  database: {
    type: "sqlite",
    connectionString: "./data/devops-agent.db",
  },
  notifications: {
    teamsWebhookUrl: "",
    whatsappApiUrl: "",
    whatsappApiKey: "",
    whatsappFromNumber: "",
  },
};

// Local storage key
const CONFIG_KEY = "devops-agent-config";

export function loadConfig(): SelfHostedConfig {
  try {
    const stored = localStorage.getItem(CONFIG_KEY);
    if (stored) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(stored) };
    }
  } catch (e) {
    console.warn("Failed to load config:", e);
  }
  return DEFAULT_CONFIG;
}

export function saveConfig(config: SelfHostedConfig): void {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

// Validate configuration with detailed checks
export function validateConfig(config: SelfHostedConfig): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate n8n configuration
  if (!config.n8n.baseUrl) {
    errors.push("n8n base URL is required");
  } else {
    try {
      const url = new URL(config.n8n.baseUrl);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        errors.push("n8n URL must use http:// or https:// protocol");
      }
    } catch {
      errors.push("n8n URL is not a valid URL");
    }
  }

  // Validate LLM configuration
  if (!config.llm.baseUrl) {
    errors.push("LLM base URL is required");
  } else {
    try {
      new URL(config.llm.baseUrl);
    } catch {
      errors.push("LLM URL is not a valid URL");
    }
  }

  if (!config.llm.model) {
    warnings.push("No LLM model specified, using default");
  }

  // Validate LiveKit configuration
  if (!config.livekit.wsUrl) {
    errors.push("LiveKit WebSocket URL is required");
  } else {
    try {
      const url = new URL(config.livekit.wsUrl);
      if (url.protocol !== 'wss:' && url.protocol !== 'ws:') {
        errors.push("LiveKit URL must use wss:// or ws:// protocol");
      }
      if (url.protocol === 'ws:' && !url.hostname.includes('localhost') && !url.hostname.includes('127.0.0.1')) {
        warnings.push("Using insecure ws:// protocol for non-localhost LiveKit server");
      }
    } catch {
      errors.push("LiveKit URL is not a valid URL");
    }
  }

  if (!config.livekit.apiKey) {
    errors.push("LiveKit API key is required");
  }

  if (!config.livekit.apiSecret) {
    errors.push("LiveKit API secret is required for token generation");
  }

  // Validate speech configuration
  if (config.speech.sttProvider === 'whisper-local' && !config.speech.sttUrl) {
    warnings.push("Whisper STT URL not configured, speech-to-text may not work");
  }

  // Validate monitoring URLs if specified
  if (config.monitoring.prometheusUrl) {
    try {
      new URL(config.monitoring.prometheusUrl);
    } catch {
      warnings.push("Prometheus URL is not a valid URL");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// Get configuration status summary
export function getConfigurationStatus(): {
  n8n: { configured: boolean; url?: string };
  llm: { configured: boolean; provider?: string; model?: string };
  livekit: { configured: boolean; url?: string };
  speech: { stt: boolean; tts: boolean };
  monitoring: { prometheus: boolean; alertmanager: boolean; grafana: boolean };
} {
  const config = loadConfig();

  return {
    n8n: {
      configured: !!config.n8n.baseUrl,
      url: config.n8n.baseUrl,
    },
    llm: {
      configured: !!config.llm.baseUrl,
      provider: config.llm.provider,
      model: config.llm.model,
    },
    livekit: {
      configured: !!(config.livekit.wsUrl && config.livekit.apiKey && config.livekit.apiSecret),
      url: config.livekit.wsUrl,
    },
    speech: {
      stt: !!config.speech.sttUrl,
      tts: !!config.speech.ttsUrl || config.speech.ttsProvider === 'elevenlabs',
    },
    monitoring: {
      prometheus: !!config.monitoring.prometheusUrl,
      alertmanager: !!config.monitoring.alertmanagerUrl,
      grafana: !!config.monitoring.grafanaUrl,
    },
  };
}

// Docker Compose template for self-hosted deployment
export const DOCKER_COMPOSE_TEMPLATE = `version: '3.8'

services:
  # n8n Automation Platform
  n8n:
    image: n8nio/n8n:latest
    ports:
      - "5678:5678"
    environment:
      - N8N_BASIC_AUTH_ACTIVE=true
      - N8N_BASIC_AUTH_USER=admin
      - N8N_BASIC_AUTH_PASSWORD=\${N8N_PASSWORD}
      - WEBHOOK_URL=http://localhost:5678/
    volumes:
      - n8n_data:/home/node/.n8n

  # Ollama LLM
  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]

  # Whisper STT
  whisper:
    image: onerahmet/openai-whisper-asr-webservice:latest
    ports:
      - "9000:9000"
    environment:
      - ASR_MODEL=base

  # Piper TTS
  piper:
    image: rhasspy/piper:latest
    ports:
      - "5500:5500"

  # LiveKit Server
  livekit:
    image: livekit/livekit-server:latest
    ports:
      - "7880:7880"
      - "7881:7881"
    environment:
      - LIVEKIT_KEYS=devkey:secret

  # Prometheus
  prometheus:
    image: prom/prometheus:latest
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus

  # Alertmanager
  alertmanager:
    image: prom/alertmanager:latest
    ports:
      - "9093:9093"
    volumes:
      - ./alertmanager.yml:/etc/alertmanager/alertmanager.yml

  # Grafana
  grafana:
    image: grafana/grafana:latest
    ports:
      - "3000:3000"
    volumes:
      - grafana_data:/var/lib/grafana

volumes:
  n8n_data:
  ollama_data:
  prometheus_data:
  grafana_data:
`;
