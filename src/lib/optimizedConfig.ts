/**
 * Optimized Configuration for Sub-500ms Latency
 *
 * This configuration optimizes the voice pipeline for minimum latency:
 * - Fast STT providers (Deepgram)
 * - Optimized LLM settings
 * - Pre-warmed connections
 * - Aggressive caching
 */

import { logger } from "./logger";

export type LatencyProfile = 'ultra-fast' | 'balanced' | 'cost-optimized';

export interface OptimizedVoiceConfig {
  // STT Configuration
  stt: {
    provider: 'deepgram' | 'assemblyai' | 'whisper';
    apiKey?: string;
    model?: string;
    language?: string;
    interimResults: boolean;
    endpointing?: number; // ms to wait before finalizing
  };

  // LLM Configuration
  llm: {
    provider: 'openai' | 'anthropic' | 'ollama';
    apiKey?: string;
    model: string;
    temperature: number;
    maxTokens: number;
    systemPrompt: string;
    streamOptimization: boolean; // Enable aggressive streaming
  };

  // TTS Configuration
  tts: {
    provider: 'elevenlabs';
    apiKey?: string;
    voiceId: string;
    modelId: string;
    stability: number;
    similarityBoost: number;
    optimizeStreamingLatency: boolean;
  };

  // VAD Configuration
  vad: {
    energyThreshold: number;
    silenceDuration: number; // Lower = faster response
    minSpeechDuration: number;
    smoothingTimeConstant: number;
  };

  // Audio Configuration
  audio: {
    chunkDurationMs: number; // Lower = more network overhead but faster
    sampleRate: number;
    channels: number;
  };

  // Performance Optimizations
  performance: {
    preWarmConnections: boolean;
    enableCaching: boolean;
    maxConcurrentRequests: number;
    requestTimeout: number;
  };
}

/**
 * Ultra-Fast Profile (<500ms target)
 * Uses fastest cloud providers, aggressive settings
 */
const ULTRA_FAST_CONFIG: OptimizedVoiceConfig = {
  stt: {
    provider: 'deepgram',
    model: 'nova-2-general', // Deepgram's fastest model
    language: 'en',
    interimResults: true,
    endpointing: 300, // Quick finalization
  },
  llm: {
    provider: 'openai',
    model: 'gpt-3.5-turbo', // Fast and good quality
    temperature: 0.7,
    maxTokens: 150, // Shorter responses for voice
    systemPrompt: 'You are a concise DevOps assistant. Keep responses under 3 sentences.',
    streamOptimization: true,
  },
  tts: {
    provider: 'elevenlabs',
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    modelId: 'eleven_turbo_v2', // Fastest model
    stability: 0.4, // Lower stability = faster generation
    similarityBoost: 0.7,
    optimizeStreamingLatency: true,
  },
  vad: {
    energyThreshold: 0.015, // Slightly higher to reduce false positives
    silenceDuration: 800, // Faster detection
    minSpeechDuration: 300,
    smoothingTimeConstant: 0.5,
  },
  audio: {
    chunkDurationMs: 100, // Smaller chunks = faster processing
    sampleRate: 16000,
    channels: 1,
  },
  performance: {
    preWarmConnections: true,
    enableCaching: true,
    maxConcurrentRequests: 3,
    requestTimeout: 5000,
  },
};

/**
 * Balanced Profile (750-1000ms target)
 * Mix of cloud and self-hosted, good quality
 */
const BALANCED_CONFIG: OptimizedVoiceConfig = {
  stt: {
    provider: 'deepgram',
    model: 'nova-2-general',
    language: 'en',
    interimResults: true,
    endpointing: 500,
  },
  llm: {
    provider: 'ollama',
    model: 'llama2:7b-chat', // Smaller, faster model
    temperature: 0.7,
    maxTokens: 250,
    systemPrompt: 'You are a helpful DevOps assistant. Be concise but thorough.',
    streamOptimization: true,
  },
  tts: {
    provider: 'elevenlabs',
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    modelId: 'eleven_turbo_v2',
    stability: 0.5,
    similarityBoost: 0.75,
    optimizeStreamingLatency: true,
  },
  vad: {
    energyThreshold: 0.01,
    silenceDuration: 1000,
    minSpeechDuration: 400,
    smoothingTimeConstant: 0.7,
  },
  audio: {
    chunkDurationMs: 150,
    sampleRate: 16000,
    channels: 1,
  },
  performance: {
    preWarmConnections: true,
    enableCaching: true,
    maxConcurrentRequests: 2,
    requestTimeout: 8000,
  },
};

/**
 * Cost-Optimized Profile (1000-1500ms target)
 * Self-hosted services, free tier
 */
const COST_OPTIMIZED_CONFIG: OptimizedVoiceConfig = {
  stt: {
    provider: 'whisper',
    interimResults: true,
    endpointing: 700,
  },
  llm: {
    provider: 'ollama',
    model: 'llama2',
    temperature: 0.7,
    maxTokens: 300,
    systemPrompt: 'You are a helpful DevOps assistant with deep technical knowledge.',
    streamOptimization: false,
  },
  tts: {
    provider: 'elevenlabs',
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    modelId: 'eleven_turbo_v2',
    stability: 0.5,
    similarityBoost: 0.75,
    optimizeStreamingLatency: false,
  },
  vad: {
    energyThreshold: 0.01,
    silenceDuration: 1500,
    minSpeechDuration: 500,
    smoothingTimeConstant: 0.8,
  },
  audio: {
    chunkDurationMs: 200,
    sampleRate: 16000,
    channels: 1,
  },
  performance: {
    preWarmConnections: false,
    enableCaching: true,
    maxConcurrentRequests: 1,
    requestTimeout: 10000,
  },
};

/**
 * Get optimized configuration for latency profile
 */
export function getOptimizedConfig(profile: LatencyProfile = 'balanced'): OptimizedVoiceConfig {
  const configs = {
    'ultra-fast': ULTRA_FAST_CONFIG,
    'balanced': BALANCED_CONFIG,
    'cost-optimized': COST_OPTIMIZED_CONFIG,
  };

  const config = configs[profile];

  // Merge with environment variables
  return {
    ...config,
    stt: {
      ...config.stt,
      apiKey: config.stt.apiKey || import.meta.env.VITE_DEEPGRAM_API_KEY,
    },
    llm: {
      ...config.llm,
      apiKey: config.llm.apiKey || import.meta.env.VITE_OPENAI_API_KEY,
    },
    tts: {
      ...config.tts,
      apiKey: config.tts.apiKey || import.meta.env.VITE_ELEVENLABS_API_KEY,
    },
  };
}

/**
 * Latency budget breakdown for each profile
 */
export const LATENCY_BUDGETS = {
  'ultra-fast': {
    vad: 50, // ms
    stt: 200,
    llm: 150,
    tts: 100,
    total: 500,
  },
  'balanced': {
    vad: 100,
    stt: 500,
    llm: 250,
    tts: 150,
    total: 1000,
  },
  'cost-optimized': {
    vad: 100,
    stt: 800,
    llm: 400,
    tts: 200,
    total: 1500,
  },
};

/**
 * Validate if services meet latency budget
 */
export interface LatencyMetrics {
  vad?: number;
  stt?: number;
  llm?: number;
  tts?: number;
  total?: number;
}

export function validateLatencyBudget(
  metrics: LatencyMetrics,
  profile: LatencyProfile
): {
  valid: boolean;
  violations: string[];
  recommendations: string[];
} {
  const budget = LATENCY_BUDGETS[profile];
  const violations: string[] = [];
  const recommendations: string[] = [];

  if (metrics.vad && metrics.vad > budget.vad) {
    violations.push(`VAD: ${metrics.vad}ms > ${budget.vad}ms budget`);
    recommendations.push('Lower VAD energyThreshold or silenceDuration');
  }

  if (metrics.stt && metrics.stt > budget.stt) {
    violations.push(`STT: ${metrics.stt}ms > ${budget.stt}ms budget`);
    if (profile !== 'ultra-fast') {
      recommendations.push('Switch to Deepgram for faster STT');
    } else {
      recommendations.push('Use smaller audio chunks or optimize network');
    }
  }

  if (metrics.llm && metrics.llm > budget.llm) {
    violations.push(`LLM: ${metrics.llm}ms > ${budget.llm}ms budget`);
    if (profile === 'cost-optimized') {
      recommendations.push('Switch to cloud LLM (OpenAI GPT-3.5) for faster responses');
    } else {
      recommendations.push('Use smaller LLM model or reduce maxTokens');
    }
  }

  if (metrics.tts && metrics.tts > budget.tts) {
    violations.push(`TTS: ${metrics.tts}ms > ${budget.tts}ms budget`);
    recommendations.push('TTS already optimized - check network latency');
  }

  if (metrics.total && metrics.total > budget.total) {
    violations.push(`Total: ${metrics.total}ms > ${budget.total}ms budget`);
  }

  return {
    valid: violations.length === 0,
    violations,
    recommendations,
  };
}

/**
 * Pre-warm connections for faster first request
 */
export async function preWarmConnections(config: OptimizedVoiceConfig): Promise<void> {
  if (!config.performance.preWarmConnections) return;

  logger.info('[Optimize] Pre-warming connections...');

  const promises: Promise<any>[] = [];

  // Pre-warm STT
  if (config.stt.provider === 'deepgram' && config.stt.apiKey) {
    promises.push(
      fetch('https://api.deepgram.com/v1/listen', {
        method: 'OPTIONS',
        headers: {
          Authorization: `Token ${config.stt.apiKey}`,
        },
      }).catch(() => {})
    );
  }

  // Pre-warm LLM
  if (config.llm.provider === 'openai' && config.llm.apiKey) {
    promises.push(
      fetch('https://api.openai.com/v1/chat/completions', {
        method: 'OPTIONS',
        headers: {
          Authorization: `Bearer ${config.llm.apiKey}`,
        },
      }).catch(() => {})
    );
  } else if (config.llm.provider === 'ollama') {
    promises.push(
      fetch(`${import.meta.env.VITE_OLLAMA_URL || 'http://localhost:11434'}/api/tags`).catch(
        () => {}
      )
    );
  }

  // Pre-warm TTS WebSocket connection URL
  if (config.tts.apiKey) {
    // Just validate the URL format
    const wsUrl = `wss://api.elevenlabs.io/v1/text-to-speech/${config.tts.voiceId}/stream-input`;
    logger.debug('[Optimize] TTS WebSocket URL prepared', { wsUrl });
  }

  await Promise.all(promises);
  logger.info('[Optimize] Connections pre-warmed');
}

/**
 * Get profile recommendation based on available resources
 */
export async function getRecommendedProfile(): Promise<{
  profile: LatencyProfile;
  reason: string;
}> {
  // Check what services are available
  const hasDeepgram = !!import.meta.env.VITE_DEEPGRAM_API_KEY;
  const hasOpenAI = !!import.meta.env.VITE_OPENAI_API_KEY;
  const hasElevenLabs = !!import.meta.env.VITE_ELEVENLABS_API_KEY;

  // Check if Ollama is running
  let hasOllama = false;
  try {
    const response = await fetch(
      `${import.meta.env.VITE_OLLAMA_URL || 'http://localhost:11434'}/api/tags`,
      { signal: AbortSignal.timeout(2000) }
    );
    hasOllama = response.ok;
  } catch {
    hasOllama = false;
  }

  // Recommend profile
  if (hasDeepgram && hasOpenAI && hasElevenLabs) {
    return {
      profile: 'ultra-fast',
      reason: 'All premium services available - sub-500ms latency possible',
    };
  }

  if ((hasDeepgram || hasOllama) && hasElevenLabs) {
    return {
      profile: 'balanced',
      reason: 'Good mix of services available - 750-1000ms latency expected',
    };
  }

  return {
    profile: 'cost-optimized',
    reason: 'Using self-hosted services - 1000-1500ms latency expected',
  };
}

/**
 * Mobile-specific optimizations
 */
export function getMobileOptimizedConfig(baseConfig: OptimizedVoiceConfig): OptimizedVoiceConfig {
  return {
    ...baseConfig,
    audio: {
      ...baseConfig.audio,
      chunkDurationMs: Math.max(baseConfig.audio.chunkDurationMs, 150), // Larger chunks on mobile
      sampleRate: 16000, // Keep lower sample rate
    },
    performance: {
      ...baseConfig.performance,
      maxConcurrentRequests: 1, // Reduce concurrent requests on mobile
      requestTimeout: baseConfig.performance.requestTimeout + 2000, // More lenient timeout
    },
    llm: {
      ...baseConfig.llm,
      maxTokens: Math.min(baseConfig.llm.maxTokens, 150), // Shorter responses on mobile
    },
  };
}

/**
 * Detect if running on mobile device
 */
export function isMobileDevice(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}
