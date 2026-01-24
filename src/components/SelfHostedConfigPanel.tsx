import { useState, useCallback } from "react";
import { 
  Settings, 
  Server, 
  Cpu, 
  Mic, 
  Video, 
  Activity, 
  Database,
  Save,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Copy,
  FileCode,
  Wifi,
  WifiOff,
  RefreshCw,
  Zap,
  MessageSquare,
  Phone
} from "lucide-react";
import { 
  loadConfig, 
  saveConfig, 
  validateConfig, 
  DEFAULT_CONFIG,
  DOCKER_COMPOSE_TEMPLATE,
  type SelfHostedConfig 
} from "@/lib/selfHostedConfig";
import { testN8nConnection, type N8nConnectionStatus } from "@/lib/n8nService";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useSecurityAudit } from "@/lib/securityAudit";

interface ConfigSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

function ConfigSection({ title, icon, children }: ConfigSectionProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        {icon}
        {title}
      </div>
      <div className="space-y-2 pl-6">
        {children}
      </div>
    </div>
  );
}

interface ConfigInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "password";
}

function ConfigInput({ label, value, onChange, placeholder, type = "text" }: ConfigInputProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-muted-foreground">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-background border border-border rounded px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-primary"
      />
    </div>
  );
}

interface ConfigSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}

function ConfigSelect({ label, value, onChange, options }: ConfigSelectProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-muted-foreground">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-background border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
        aria-label={label}
        title={label}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

export function SelfHostedConfigPanel() {
  const [config, setConfig] = useState<SelfHostedConfig>(loadConfig);
  const [saved, setSaved] = useState(false);
  const [showDocker, setShowDocker] = useState(false);
  const [n8nStatus, setN8nStatus] = useState<N8nConnectionStatus | null>(null);
  const [isTestingN8n, setIsTestingN8n] = useState(false);
  const { auditConfigChange, auditAccess } = useSecurityAudit();
  
  const validation = validateConfig(config);

  const testN8n = useCallback(async () => {
    setIsTestingN8n(true);
    // Save current config first so test uses it
    saveConfig(config);
    const status = await testN8nConnection();
    setN8nStatus(status);
    setIsTestingN8n(false);
    
    if (status.connected) {
      toast.success(`Connected to n8n${status.version ? ` v${status.version}` : ""}`);
      auditAccess("n8n", "connection_test", "success");
    } else {
      toast.error(status.error || "Failed to connect to n8n");
      auditAccess("n8n", "connection_test", "error");
    }
  }, [config]);
  const handleSave = () => {
    saveConfig(config);
    setSaved(true);
    auditConfigChange("SelfHosted", "User updated global configuration");
    toast.success("Configuration saved and audited");
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
  };

  const copyDockerCompose = () => {
    navigator.clipboard.writeText(DOCKER_COMPOSE_TEMPLATE);
  };

  const updateConfig = <K extends keyof SelfHostedConfig>(
    section: K,
    key: keyof SelfHostedConfig[K],
    value: string
  ) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
  };

  return (
    <div className="terminal-card">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-primary" />
          <span className="font-medium text-sm">Self-Hosted Configuration</span>
        </div>
        <div className="flex items-center gap-2">
          {validation.valid ? (
            <span className="flex items-center gap-1 text-xs text-primary">
              <CheckCircle2 className="w-3 h-3" /> Valid
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs text-destructive">
              <XCircle className="w-3 h-3" /> {validation.errors.length} errors
            </span>
          )}
        </div>
      </div>

      <div className="p-4 space-y-6 max-h-[500px] overflow-y-auto">
        {/* n8n Configuration */}
        <ConfigSection title="n8n Automation" icon={<Server className="w-4 h-4 text-terminal-amber" />}>
          <ConfigInput
            label="Base URL"
            value={config.n8n.baseUrl}
            onChange={(v) => updateConfig("n8n", "baseUrl", v)}
            placeholder="http://localhost:5678"
          />
          <ConfigSelect
            label="Authentication"
            value={config.n8n.authType}
            onChange={(v) => updateConfig("n8n", "authType", v)}
            options={[
              { value: "none", label: "No Authentication" },
              { value: "apikey", label: "API Key (Bearer Token)" },
              { value: "basic", label: "Basic Auth" },
            ]}
          />
          {config.n8n.authType === "apikey" && (
            <ConfigInput
              label="API Key"
              value={config.n8n.apiKey || ""}
              onChange={(v) => updateConfig("n8n", "apiKey", v)}
              type="password"
              placeholder="your-n8n-api-key"
            />
          )}
          
          {/* Test Connection Button */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={testN8n}
              disabled={isTestingN8n}
              className="flex items-center gap-2 px-3 py-1.5 bg-terminal-amber/20 text-terminal-amber rounded text-xs font-medium hover:bg-terminal-amber/30 transition-colors disabled:opacity-50"
            >
              {isTestingN8n ? (
                <>
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <Wifi className="w-3 h-3" />
                  Test Connection
                </>
              )}
            </button>
            
            {n8nStatus && (
              <span className={cn(
                "flex items-center gap-1 text-xs",
                n8nStatus.connected ? "text-primary" : "text-destructive"
              )}>
                {n8nStatus.connected ? (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    Connected{n8nStatus.version && ` (v${n8nStatus.version})`}
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3" />
                    {n8nStatus.error}
                  </>
                )}
              </span>
            )}
          </div>
        </ConfigSection>

        {/* LLM Configuration */}
        <ConfigSection title="LLM Provider" icon={<Cpu className="w-4 h-4 text-primary" />}>
          <ConfigSelect
            label="Provider"
            value={config.llm.provider}
            onChange={(v) => updateConfig("llm", "provider", v)}
            options={[
              { value: "ollama", label: "Ollama" },
              { value: "vllm", label: "vLLM" },
              { value: "localai", label: "LocalAI" },
              { value: "openai-compatible", label: "OpenAI Compatible" },
            ]}
          />
          <ConfigInput
            label="Base URL"
            value={config.llm.baseUrl}
            onChange={(v) => updateConfig("llm", "baseUrl", v)}
            placeholder="http://localhost:11434"
          />
          <ConfigInput
            label="Model"
            value={config.llm.model}
            onChange={(v) => updateConfig("llm", "model", v)}
            placeholder="llama3.1:8b"
          />
        </ConfigSection>

        {/* Speech Configuration */}
        <ConfigSection title="Speech (STT/TTS)" icon={<Mic className="w-4 h-4 text-accent" />}>
          <ConfigSelect
            label="STT Provider"
            value={config.speech.sttProvider}
            onChange={(v) => updateConfig("speech", "sttProvider", v)}
            options={[
              { value: "whisper-local", label: "Whisper (Local/faster-whisper)" },
              { value: "whisper-api", label: "Whisper API (OpenAI compatible)" },
              { value: "deepgram", label: "Deepgram" },
              { value: "azure", label: "Azure Speech" },
            ]}
          />
          <ConfigInput
            label="STT URL"
            value={config.speech.sttUrl || ""}
            onChange={(v) => updateConfig("speech", "sttUrl", v)}
            placeholder="http://localhost:9000"
          />
          <p className="text-xs text-muted-foreground pl-1">
            For faster-whisper-server, use /asr endpoint. For OpenAI compatible, use /v1/audio/transcriptions.
          </p>
          <ConfigSelect
            label="TTS Provider"
            value={config.speech.ttsProvider}
            onChange={(v) => updateConfig("speech", "ttsProvider", v)}
            options={[
              { value: "piper", label: "Piper (Local)" },
              { value: "coqui", label: "Coqui TTS" },
              { value: "elevenlabs", label: "ElevenLabs" },
              { value: "cartesia", label: "Cartesia" },
            ]}
          />
          <ConfigInput
            label="TTS URL"
            value={config.speech.ttsUrl || ""}
            onChange={(v) => updateConfig("speech", "ttsUrl", v)}
            placeholder="http://localhost:5500"
          />
        </ConfigSection>

        {/* LiveKit Configuration */}
        <ConfigSection title="LiveKit" icon={<Video className="w-4 h-4 text-terminal-red" />}>
          <ConfigInput
            label="WebSocket URL"
            value={config.livekit.wsUrl}
            onChange={(v) => updateConfig("livekit", "wsUrl", v)}
            placeholder="wss://livekit.local:7880"
          />
          <ConfigInput
            label="API Key"
            value={config.livekit.apiKey}
            onChange={(v) => updateConfig("livekit", "apiKey", v)}
          />
          <ConfigInput
            label="API Secret"
            value={config.livekit.apiSecret || ""}
            onChange={(v) => updateConfig("livekit", "apiSecret", v)}
            type="password"
            placeholder="For token generation"
          />
        </ConfigSection>

        {/* Notifications Configuration */}
        <ConfigSection title="Teams & WhatsApp" icon={<MessageSquare className="w-4 h-4 text-accent" />}>
          <ConfigInput
            label="Teams Webhook URL"
            value={config.notifications?.teamsWebhookUrl || ""}
            onChange={(v) => updateConfig("notifications", "teamsWebhookUrl", v)}
            placeholder="https://outlook.office.com/webhook/..."
          />
          <ConfigInput
            label="WhatsApp API URL"
            value={config.notifications?.whatsappApiUrl || ""}
            onChange={(v) => updateConfig("notifications", "whatsappApiUrl", v)}
            placeholder="https://graph.facebook.com/v18.0/..."
          />
          <ConfigInput
            label="WhatsApp API Key"
            value={config.notifications?.whatsappApiKey || ""}
            onChange={(v) => updateConfig("notifications", "whatsappApiKey", v)}
            type="password"
          />
          <ConfigInput
            label="WhatsApp From Number"
            value={config.notifications?.whatsappFromNumber || ""}
            onChange={(v) => updateConfig("notifications", "whatsappFromNumber", v)}
            placeholder="+1234567890"
          />
        </ConfigSection>

        {/* Monitoring Configuration */}
        <ConfigSection title="Monitoring Stack" icon={<Activity className="w-4 h-4 text-primary" />}>
          <ConfigInput
            label="Prometheus URL"
            value={config.monitoring.prometheusUrl}
            onChange={(v) => updateConfig("monitoring", "prometheusUrl", v)}
            placeholder="http://prometheus:9090"
          />
          <ConfigInput
            label="Alertmanager URL"
            value={config.monitoring.alertmanagerUrl}
            onChange={(v) => updateConfig("monitoring", "alertmanagerUrl", v)}
            placeholder="http://alertmanager:9093"
          />
          <ConfigInput
            label="Grafana URL"
            value={config.monitoring.grafanaUrl}
            onChange={(v) => updateConfig("monitoring", "grafanaUrl", v)}
            placeholder="http://grafana:3000"
          />
        </ConfigSection>

        {/* StackStorm Configuration */}
        <ConfigSection title="StackStorm" icon={<Zap className="w-4 h-4 text-terminal-amber" />}>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="enable-stackstorm"
              checked={config.stackstorm?.enabled || false}
              onChange={(e) => updateConfig("stackstorm", "enabled", e.target.checked ? "true" : "")}
              className="rounded border-border"
              aria-label="Enable StackStorm Integration"
            />
            <label htmlFor="enable-stackstorm" className="text-sm cursor-pointer">Enable StackStorm Integration</label>
          </div>
          <ConfigInput
            label="API URL"
            value={config.stackstorm?.apiUrl || ""}
            onChange={(v) => updateConfig("stackstorm", "apiUrl", v)}
            placeholder="http://localhost:9101"
          />
          <ConfigInput
            label="API Key"
            value={config.stackstorm?.apiKey || ""}
            onChange={(v) => updateConfig("stackstorm", "apiKey", v)}
            type="password"
          />
        </ConfigSection>

        {/* Database Configuration */}
        <ConfigSection title="Database" icon={<Database className="w-4 h-4 text-accent" />}>
          <ConfigSelect
            label="Type"
            value={config.database.type}
            onChange={(v) => updateConfig("database", "type", v)}
            options={[
              { value: "sqlite", label: "SQLite" },
              { value: "postgres", label: "PostgreSQL" },
              { value: "mysql", label: "MySQL" },
            ]}
          />
          <ConfigInput
            label="Connection String"
            value={config.database.connectionString}
            onChange={(v) => updateConfig("database", "connectionString", v)}
            placeholder="./data/devops-agent.db"
          />
        </ConfigSection>

        {/* Docker Compose */}
        <div className="pt-4 border-t border-border">
          <button
            onClick={() => setShowDocker(!showDocker)}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <FileCode className="w-4 h-4" />
            {showDocker ? "Hide" : "Show"} Docker Compose Template
          </button>
          
          {showDocker && (
            <div className="mt-3 relative">
              <button
                onClick={copyDockerCompose}
                className="absolute top-2 right-2 p-1.5 bg-muted/50 rounded hover:bg-muted transition-colors"
                title="Copy to clipboard"
              >
                <Copy className="w-4 h-4" />
              </button>
              <pre className="bg-background border border-border rounded p-3 text-xs font-mono overflow-x-auto max-h-60 overflow-y-auto">
                {DOCKER_COMPOSE_TEMPLATE}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-border flex items-center justify-between">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Reset to Defaults
        </button>
        <button
          onClick={handleSave}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded text-sm font-medium transition-colors",
            saved 
              ? "bg-primary/20 text-primary" 
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          {saved ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Saved!
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Configuration
            </>
          )}
        </button>
      </div>
    </div>
  );
}
