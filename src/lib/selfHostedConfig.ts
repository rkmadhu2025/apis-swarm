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
    baseUrl: "http://localhost:5678",
    webhookPath: "/webhook",
    authType: "none",
  },
  llm: {
    provider: "ollama",
    baseUrl: "http://localhost:11434",
    model: "llama3.1:8b",
  },
  speech: {
    sttProvider: "whisper-local",
    sttUrl: "http://localhost:9000",
    ttsProvider: "piper",
    ttsUrl: "http://localhost:5500",
  },
  livekit: {
    wsUrl: "wss://livekit.rmadhu.in",
    apiKey: "APILiveKitea9ad8be",
    apiSecret: "Y7q3ozbm6nh0vp90a639bLBTH1PfYk8vBPHxX3Su1Vjm",
  },
  monitoring: {
    prometheusUrl: "http://prometheus:9090",
    alertmanagerUrl: "http://alertmanager:9093",
    grafanaUrl: "http://grafana:3000",
  },
  stackstorm: {
    apiUrl: "http://localhost:9101",
    enabled: false,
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

// Validate configuration
export function validateConfig(config: SelfHostedConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!config.n8n.baseUrl) {
    errors.push("n8n base URL is required");
  }
  
  if (!config.llm.baseUrl) {
    errors.push("LLM base URL is required");
  }
  
  if (!config.livekit.wsUrl) {
    errors.push("LiveKit WebSocket URL is required");
  }
  
  return {
    valid: errors.length === 0,
    errors,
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
