// TTS Provider Selector - Switch between Piper and ElevenLabs
import { useState, useEffect } from "react";
import { 
  Volume2, 
  Mic, 
  Zap, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  ChevronDown,
  Sparkles,
  Server
} from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  testTTSConnection, 
  getCurrentProvider, 
  type TTSProvider,
  type TTSProviderStatus
} from "@/lib/ttsProviderService";
import { loadConfig, saveConfig, type SelfHostedConfig } from "@/lib/selfHostedConfig";

interface TTSProviderSelectorProps {
  onProviderChange?: (provider: TTSProvider) => void;
  compact?: boolean;
  className?: string;
}

export function TTSProviderSelector({
  onProviderChange,
  compact = false,
  className
}: TTSProviderSelectorProps) {
  const [currentProvider, setCurrentProvider] = useState<TTSProvider>(getCurrentProvider());
  const [piperStatus, setPiperStatus] = useState<TTSProviderStatus | null>(null);
  const [elevenLabsStatus, setElevenLabsStatus] = useState<TTSProviderStatus | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  
  // Test both providers on mount
  useEffect(() => {
    const testProviders = async () => {
      setIsTesting(true);
      
      const [piper, elevenlabs] = await Promise.all([
        testTTSConnection("piper"),
        testTTSConnection("elevenlabs")
      ]);
      
      setPiperStatus(piper);
      setElevenLabsStatus(elevenlabs);
      setIsTesting(false);
    };
    
    testProviders();
  }, []);
  
  const handleSelectProvider = (provider: TTSProvider) => {
    const config = loadConfig();
    const updatedConfig: SelfHostedConfig = {
      ...config,
      speech: {
        ...config.speech,
        ttsProvider: provider
      }
    };
    saveConfig(updatedConfig);
    setCurrentProvider(provider);
    onProviderChange?.(provider);
    setIsExpanded(false);
  };
  
  const getProviderStatus = (provider: TTSProvider) => {
    return provider === "elevenlabs" ? elevenLabsStatus : piperStatus;
  };
  
  const currentStatus = getProviderStatus(currentProvider);
  
  if (compact) {
    return (
      <div className={cn("relative", className)}>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
            "border border-border hover:border-primary/50",
            currentStatus?.connected 
              ? "bg-primary/10 text-primary" 
              : "bg-muted text-muted-foreground"
          )}
        >
          {currentProvider === "elevenlabs" ? (
            <Sparkles className="w-3 h-3" />
          ) : (
            <Server className="w-3 h-3" />
          )}
          <span className="uppercase">{currentProvider}</span>
          {currentStatus?.quality === "high" && (
            <span className="px-1 py-0.5 bg-accent/20 text-accent rounded text-[9px]">HD</span>
          )}
          <ChevronDown className={cn(
            "w-3 h-3 transition-transform",
            isExpanded && "rotate-180"
          )} />
        </button>
        
        {isExpanded && (
          <div className="absolute top-full left-0 mt-1 w-48 bg-card border border-border rounded-lg shadow-lg z-50 overflow-hidden">
            <ProviderOption
              provider="piper"
              label="Piper (Self-Hosted)"
              description="Low latency, local processing"
              icon={<Server className="w-4 h-4" />}
              status={piperStatus}
              isSelected={currentProvider === "piper"}
              onClick={() => handleSelectProvider("piper")}
            />
            <ProviderOption
              provider="elevenlabs"
              label="ElevenLabs"
              description="Premium HD voices"
              icon={<Sparkles className="w-4 h-4" />}
              status={elevenLabsStatus}
              isSelected={currentProvider === "elevenlabs"}
              onClick={() => handleSelectProvider("elevenlabs")}
              badge="HD"
            />
          </div>
        )}
      </div>
    );
  }
  
  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Voice Provider</span>
        </div>
        {isTesting && (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            Testing...
          </span>
        )}
      </div>
      
      <div className="grid grid-cols-2 gap-2">
        <ProviderCard
          provider="piper"
          label="Piper"
          description="Self-hosted TTS"
          icon={<Server className="w-5 h-5" />}
          status={piperStatus}
          isSelected={currentProvider === "piper"}
          onClick={() => handleSelectProvider("piper")}
        />
        <ProviderCard
          provider="elevenlabs"
          label="ElevenLabs"
          description="Premium HD voices"
          icon={<Sparkles className="w-5 h-5" />}
          status={elevenLabsStatus}
          isSelected={currentProvider === "elevenlabs"}
          onClick={() => handleSelectProvider("elevenlabs")}
          badge="HD"
        />
      </div>
    </div>
  );
}

interface ProviderCardProps {
  provider: TTSProvider;
  label: string;
  description: string;
  icon: React.ReactNode;
  status: TTSProviderStatus | null;
  isSelected: boolean;
  onClick: () => void;
  badge?: string;
}

function ProviderCard({
  provider,
  label,
  description,
  icon,
  status,
  isSelected,
  onClick,
  badge
}: ProviderCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "p-3 rounded-lg border text-left transition-all",
        isSelected 
          ? "border-primary bg-primary/10 ring-1 ring-primary/30" 
          : "border-border hover:border-primary/50 hover:bg-muted/50"
      )}
    >
      <div className="flex items-start justify-between mb-2">
        <div className={cn(
          "p-2 rounded-lg",
          isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
        )}>
          {icon}
        </div>
        {badge && (
          <span className="px-1.5 py-0.5 bg-accent/20 text-accent rounded text-[9px] font-semibold">
            {badge}
          </span>
        )}
      </div>
      
      <div className="space-y-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-[10px] text-muted-foreground">{description}</p>
      </div>
      
      <div className="mt-2 flex items-center gap-1">
        {status === null ? (
          <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
        ) : status.connected ? (
          <>
            <CheckCircle2 className="w-3 h-3 text-primary" />
            <span className="text-[10px] text-primary">
              {status.latency ? `${status.latency}ms` : "Ready"}
            </span>
          </>
        ) : (
          <>
            <AlertCircle className="w-3 h-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">
              {status.error?.substring(0, 20) || "Not configured"}
            </span>
          </>
        )}
      </div>
    </button>
  );
}

interface ProviderOptionProps {
  provider: TTSProvider;
  label: string;
  description: string;
  icon: React.ReactNode;
  status: TTSProviderStatus | null;
  isSelected: boolean;
  onClick: () => void;
  badge?: string;
}

function ProviderOption({
  provider,
  label,
  description,
  icon,
  status,
  isSelected,
  onClick,
  badge
}: ProviderOptionProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-3 text-left transition-colors",
        isSelected 
          ? "bg-primary/10" 
          : "hover:bg-muted/50"
      )}
    >
      <div className={cn(
        "p-1.5 rounded",
        isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
      )}>
        {icon}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium truncate">{label}</span>
          {badge && (
            <span className="px-1 py-0.5 bg-accent/20 text-accent rounded text-[8px] font-semibold">
              {badge}
            </span>
          )}
        </div>
        <p className="text-[9px] text-muted-foreground truncate">{description}</p>
      </div>
      
      <div className="flex-shrink-0">
        {status === null ? (
          <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
        ) : status.connected ? (
          <CheckCircle2 className="w-3 h-3 text-primary" />
        ) : (
          <AlertCircle className="w-3 h-3 text-muted-foreground" />
        )}
      </div>
    </button>
  );
}
