# Critical Fixes Implementation Guide

## 🚨 IMMEDIATE ACTION REQUIRED

### 1. Secure LiveKit Credentials (5 minutes)

**Step 1:** Update `src/lib/selfHostedConfig.ts`

Replace lines 86-90 with:
```typescript
livekit: {
  wsUrl: import.meta.env.VITE_LIVEKIT_WS_URL || "wss://livekit.example.com",
  apiKey: import.meta.env.VITE_LIVEKIT_API_KEY || "",
  apiSecret: import.meta.env.VITE_LIVEKIT_API_SECRET || "",
},
```

**Step 2:** Add to your `.env` file:
```bash
VITE_LIVEKIT_WS_URL=wss://livekit.rmadhu.in
VITE_LIVEKIT_API_KEY=APILiveKitea9ad8be
VITE_LIVEKIT_API_SECRET=Y7q3ozbm6nh0vp90a639bLBTH1PfYk8vBPHxX3Su1Vjm
```

**Step 3:** Remove `.env` from git tracking:
```bash
git rm --cached .env
git commit -m "Remove .env from version control"
```

**Step 4:** Rotate your LiveKit credentials at https://livekit.rmadhu.in

---

### 2. Add Error Boundary (10 minutes)

**Create:** `src/components/ErrorBoundary.tsx`

```typescript
import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    // TODO: Send to error tracking service (Sentry, LogRocket, etc.)
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="glass-card p-8 max-w-md text-center">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-destructive" />
            <h2 className="text-2xl font-bold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-6">
              {this.state.error?.message || "An unexpected error occurred"}
            </p>
            <Button onClick={this.handleReset}>Reload Application</Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

**Update:** `src/App.tsx`

```typescript
import { ErrorBoundary } from "@/components/ErrorBoundary";

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);
```

---

### 3. Add Environment Validation (10 minutes)

**Create:** `src/lib/env.ts`

```typescript
import { z } from "zod";

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url("Invalid Supabase URL"),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1, "Supabase key required"),
  VITE_SUPABASE_PROJECT_ID: z.string().min(1, "Supabase project ID required"),
  VITE_LIVEKIT_WS_URL: z.string().url("Invalid LiveKit URL").optional(),
  VITE_LIVEKIT_API_KEY: z.string().optional(),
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
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.errors.map(e => `${e.path.join(".")}: ${e.message}`);
      console.error("❌ Environment validation failed:");
      messages.forEach(msg => console.error(`  - ${msg}`));
      throw new Error(
        "Missing or invalid environment variables. Please check your .env file.\n" +
        "Copy .env.example to .env and fill in the required values."
      );
    }
    throw error;
  }
}
```

**Update:** `src/main.tsx`

```typescript
import { validateEnv } from "./lib/env";

// Validate environment before rendering
try {
  validateEnv();
} catch (error) {
  document.body.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #0a0a0a; color: #fff; font-family: system-ui;">
      <div style="max-width: 600px; padding: 2rem; background: rgba(255,255,255,0.05); border-radius: 1rem; border: 1px solid rgba(255,255,255,0.1);">
        <h1 style="color: #ef4444; margin-bottom: 1rem;">⚠️ Configuration Error</h1>
        <p style="margin-bottom: 1rem; color: #a1a1aa;">${error.message}</p>
        <pre style="background: rgba(0,0,0,0.3); padding: 1rem; border-radius: 0.5rem; overflow-x: auto; font-size: 0.875rem;">
cp .env.example .env
# Then edit .env with your values
        </pre>
      </div>
    </div>
  `;
  throw error;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

---

### 4. Create Logger Utility (15 minutes)

**Create:** `src/lib/logger.ts`

```typescript
type LogLevel = "debug" | "info" | "warn" | "error";

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: any;
}

class Logger {
  private isDevelopment = import.meta.env.DEV;
  private logs: LogEntry[] = [];
  private maxLogs = 100;

  private log(level: LogLevel, message: string, ...args: any[]) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

    // Store log entry
    this.logs.push({
      timestamp,
      level,
      message,
      data: args.length > 0 ? args : undefined,
    });

    // Keep only last N logs
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Console output
    if (!this.isDevelopment && level === "debug") return;

    switch (level) {
      case "error":
        console.error(prefix, message, ...args);
        // TODO: Send to error tracking service (Sentry, LogRocket)
        break;
      case "warn":
        console.warn(prefix, message, ...args);
        break;
      case "info":
        console.info(prefix, message, ...args);
        break;
      case "debug":
        console.log(prefix, message, ...args);
        break;
    }
  }

  debug(message: string, ...args: any[]) {
    this.log("debug", message, ...args);
  }

  info(message: string, ...args: any[]) {
    this.log("info", message, ...args);
  }

  warn(message: string, ...args: any[]) {
    this.log("warn", message, ...args);
  }

  error(message: string, ...args: any[]) {
    this.log("error", message, ...args);
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  clearLogs() {
    this.logs = [];
  }
}

export const logger = new Logger();
```

**Usage Example:** Replace in `src/lib/whisperService.ts`

```typescript
// Before
console.log("[AudioRecorder] Recording started");

// After
import { logger } from "./logger";
logger.debug("[AudioRecorder] Recording started");
```

**Bulk Replace Command:**
```bash
# Find all console.log usage
grep -r "console.log" src/

# Then manually replace with logger.debug()
```

---

### 5. Add Rate Limiting (20 minutes)

**Create:** `src/lib/rateLimiter.ts`

```typescript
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

  reset(key: string) {
    this.requests.delete(key);
  }
}

export const rateLimiter = new RateLimiter();

export const RATE_LIMITS = {
  WHISPER: { maxRequests: 10, windowMs: 60000 }, // 10 per minute
  TTS: { maxRequests: 20, windowMs: 60000 },     // 20 per minute
  CHAT: { maxRequests: 30, windowMs: 60000 },    // 30 per minute
  N8N: { maxRequests: 15, windowMs: 60000 },     // 15 per minute
};
```

**Apply in:** `src/lib/whisperService.ts`

```typescript
import { rateLimiter, RATE_LIMITS } from "./rateLimiter";
import { toast } from "sonner";

export async function transcribeAudio(
  audioBlob: Blob,
  config?: Partial<WhisperConfig>
): Promise<WhisperTranscription> {
  // Rate limiting
  if (!rateLimiter.isAllowed("whisper", RATE_LIMITS.WHISPER)) {
    const waitTime = rateLimiter.getRemainingTime("whisper", RATE_LIMITS.WHISPER);
    const waitSeconds = Math.ceil(waitTime / 1000);
    toast.error(`Rate limit exceeded. Please wait ${waitSeconds} seconds.`);
    throw new Error(`Rate limit exceeded. Try again in ${waitSeconds}s`);
  }

  // ... rest of existing code
}
```

---

### 6. Add Retry Logic (15 minutes)

**Create:** `src/lib/retry.ts`

```typescript
interface RetryConfig {
  maxAttempts: number;
  delayMs: number;
  backoff: "linear" | "exponential";
  retryableStatuses?: number[];
  onRetry?: (attempt: number, error: Error) => void;
}

const DEFAULT_CONFIG: RetryConfig = {
  maxAttempts: 3,
  delayMs: 1000,
  backoff: "exponential",
  retryableStatuses: [408, 429, 500, 502, 503, 504],
};

export async function withRetry<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  let lastError: Error;

  for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Don't retry on last attempt
      if (attempt === finalConfig.maxAttempts) break;

      // Check if error is retryable
      if (error instanceof Response) {
        if (!finalConfig.retryableStatuses?.includes(error.status)) {
          throw error;
        }
      }

      // Calculate delay
      const delay =
        finalConfig.backoff === "exponential"
          ? finalConfig.delayMs * Math.pow(2, attempt - 1)
          : finalConfig.delayMs * attempt;

      // Call retry callback
      finalConfig.onRetry?.(attempt, lastError);

      // Wait before retry
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}
```

**Usage in:** `src/lib/whisperService.ts`

```typescript
import { withRetry } from "./retry";

async function tryTranscribe(
  endpoint: string, 
  formData: FormData,
  apiKey?: string
): Promise<WhisperTranscription> {
  return withRetry(
    async () => {
      const headers: HeadersInit = {};
      
      if (apiKey) {
        headers["Authorization"] = `Bearer ${apiKey}`;
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: formData,
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Whisper API error ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      
      // ... rest of parsing logic
    },
    {
      maxAttempts: 2,
      delayMs: 500,
      onRetry: (attempt) => {
        logger.warn(`Retrying Whisper transcription (attempt ${attempt})`);
      },
    }
  );
}
```

---

## 📋 Testing Your Changes

After implementing the fixes:

```bash
# 1. Install dependencies (if needed)
npm install

# 2. Copy environment file
cp .env.example .env

# 3. Edit .env with your actual values
# (Use your preferred editor)

# 4. Run development server
npm run dev

# 5. Test error boundary
# - Temporarily add: throw new Error("Test") in a component
# - Verify error boundary shows

# 6. Test environment validation
# - Remove a required env var from .env
# - Verify validation error shows

# 7. Test rate limiting
# - Click voice button rapidly
# - Verify rate limit message appears
```

---

## 🔍 Verification Checklist

- [ ] No hardcoded secrets in code
- [ ] `.env` not tracked in git
- [ ] `.env.example` exists with placeholders
- [ ] Error boundary catches errors gracefully
- [ ] Environment validation shows clear errors
- [ ] Logger replaces console.log statements
- [ ] Rate limiting prevents abuse
- [ ] Retry logic handles transient failures

---

## 📚 Next Steps

After completing these critical fixes:

1. **Review the full CODE_REVIEW.md** for medium/low priority items
2. **Add unit tests** for critical services
3. **Enable TypeScript strict mode** gradually
4. **Set up monitoring** (Sentry, LogRocket, etc.)
5. **Create deployment documentation**

---

## 🆘 Need Help?

If you encounter issues:

1. Check browser console for errors
2. Verify `.env` file has all required values
3. Ensure services (Ollama, Whisper, etc.) are running
4. Review the CODE_REVIEW.md for detailed explanations

---

**Estimated Total Time: 1-2 hours**

Good luck! 🚀
