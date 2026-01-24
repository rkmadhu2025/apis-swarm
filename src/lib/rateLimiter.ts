interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

class RateLimiter {
  private requests: Map<string, number[]> = new Map();

  isAllowed(key: string, config: RateLimitConfig): boolean {
    const now = Date.now();
    const windowStart = now - config.windowMs;
    
    const timestamps = this.requests.get(key) || [];
    const recentRequests = timestamps.filter(t => t > windowStart);
    
    if (recentRequests.length >= config.maxRequests) {
      return false;
    }
    
    recentRequests.push(now);
    this.requests.set(key, recentRequests);
    return true;
  }

  getRemainingTime(key: string, config: RateLimitConfig): number {
    const timestamps = this.requests.get(key) || [];
    if (timestamps.length === 0) return 0;
    
    const oldestRequest = timestamps[0];
    const windowEnd = oldestRequest + config.windowMs;
    return Math.max(0, windowEnd - Date.now());
  }

  getRemainingRequests(key: string, config: RateLimitConfig): number {
    const now = Date.now();
    const windowStart = now - config.windowMs;
    
    const timestamps = this.requests.get(key) || [];
    const recentRequests = timestamps.filter(t => t > windowStart);
    
    return Math.max(0, config.maxRequests - recentRequests.length);
  }

  reset(key: string) {
    this.requests.delete(key);
  }

  resetAll() {
    this.requests.clear();
  }
}

export const rateLimiter = new RateLimiter();

// Rate limit configurations
export const RATE_LIMITS = {
  WHISPER: { maxRequests: 10, windowMs: 60000 }, // 10 per minute
  TTS: { maxRequests: 20, windowMs: 60000 },     // 20 per minute
  CHAT: { maxRequests: 30, windowMs: 60000 },    // 30 per minute
  N8N: { maxRequests: 15, windowMs: 60000 },     // 15 per minute
  OLLAMA: { maxRequests: 30, windowMs: 60000 },  // 30 per minute
  LIVEKIT: { maxRequests: 5, windowMs: 60000 },  // 5 per minute
} as const;

export type RateLimitKey = keyof typeof RATE_LIMITS;
