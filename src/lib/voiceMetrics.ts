/**
 * Voice Assistant Metrics & Analytics
 *
 * Tracks performance metrics, usage analytics, and errors
 * for monitoring and optimization
 */

import { logger } from "./logger";

export interface VoiceMetrics {
  // Latency metrics (ms)
  vadDetection?: number;
  sttTranscription?: number;
  llmFirstToken?: number;
  llmComplete?: number;
  ttsFirstAudio?: number;
  ttsComplete?: number;
  endToEnd?: number;

  // Count metrics
  tokenCount?: number;
  wordCount?: number;
  characterCount?: number;

  // Quality metrics
  transcriptionConfidence?: number;
  audioQuality?: number;

  // Metadata
  timestamp: number;
  sessionId: string;
  userMessage?: string;
  aiResponse?: string;
}

export interface VoiceSession {
  sessionId: string;
  startTime: number;
  endTime?: number;
  messageCount: number;
  metrics: VoiceMetrics[];
  errors: VoiceError[];
}

export interface VoiceError {
  timestamp: number;
  component: 'vad' | 'stt' | 'llm' | 'tts' | 'audio';
  error: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recovered: boolean;
}

export interface PerformanceStats {
  // Averages
  avgVadLatency: number;
  avgSttLatency: number;
  avgLlmFirstToken: number;
  avgLlmComplete: number;
  avgTtsFirstAudio: number;
  avgEndToEnd: number;

  // Percentiles
  p50EndToEnd: number; // Median
  p95EndToEnd: number;
  p99EndToEnd: number;

  // Counts
  totalSessions: number;
  totalMessages: number;
  totalErrors: number;
  errorRate: number;

  // Quality
  avgTranscriptionConfidence: number;
}

/**
 * Metrics tracker class
 */
class VoiceMetricsTracker {
  private sessions: Map<string, VoiceSession> = new Map();
  private currentSessionId: string | null = null;
  private metricsBuffer: VoiceMetrics[] = [];
  private maxBufferSize: number = 100;

  /**
   * Start a new session
   */
  startSession(sessionId: string): void {
    this.currentSessionId = sessionId;
    this.sessions.set(sessionId, {
      sessionId,
      startTime: Date.now(),
      messageCount: 0,
      metrics: [],
      errors: [],
    });
    logger.info('[Metrics] Session started', { sessionId });
  }

  /**
   * End current session
   */
  endSession(): void {
    if (!this.currentSessionId) return;

    const session = this.sessions.get(this.currentSessionId);
    if (session) {
      session.endTime = Date.now();
      const duration = session.endTime - session.startTime;
      logger.info('[Metrics] Session ended', {
        sessionId: this.currentSessionId,
        duration,
        messages: session.messageCount,
      });
    }

    this.currentSessionId = null;
  }

  /**
   * Record metrics for a conversation turn
   */
  recordMetrics(metrics: Partial<VoiceMetrics>): void {
    if (!this.currentSessionId) {
      logger.warn('[Metrics] No active session - metrics not recorded');
      return;
    }

    const fullMetrics: VoiceMetrics = {
      ...metrics,
      timestamp: Date.now(),
      sessionId: this.currentSessionId,
    };

    const session = this.sessions.get(this.currentSessionId);
    if (session) {
      session.metrics.push(fullMetrics);
      session.messageCount++;
    }

    // Add to buffer for analytics
    this.metricsBuffer.push(fullMetrics);
    if (this.metricsBuffer.length > this.maxBufferSize) {
      this.metricsBuffer.shift(); // Remove oldest
    }

    // Log if end-to-end latency is available
    if (fullMetrics.endToEnd) {
      logger.info('[Metrics] End-to-end latency', {
        latency: fullMetrics.endToEnd,
        breakdown: {
          vad: fullMetrics.vadDetection,
          stt: fullMetrics.sttTranscription,
          llm: fullMetrics.llmFirstToken,
          tts: fullMetrics.ttsFirstAudio,
        },
      });
    }
  }

  /**
   * Record an error
   */
  recordError(
    component: VoiceError['component'],
    error: string,
    severity: VoiceError['severity'] = 'medium',
    recovered: boolean = false
  ): void {
    if (!this.currentSessionId) return;

    const session = this.sessions.get(this.currentSessionId);
    if (session) {
      session.errors.push({
        timestamp: Date.now(),
        component,
        error,
        severity,
        recovered,
      });
    }

    logger.error('[Metrics] Error recorded', {
      component,
      error,
      severity,
      recovered,
    });
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats(): PerformanceStats {
    const allMetrics = Array.from(this.sessions.values()).flatMap((s) => s.metrics);

    if (allMetrics.length === 0) {
      return this.getEmptyStats();
    }

    // Calculate averages
    const avgVadLatency = this.average(allMetrics.map((m) => m.vadDetection).filter(Boolean));
    const avgSttLatency = this.average(
      allMetrics.map((m) => m.sttTranscription).filter(Boolean)
    );
    const avgLlmFirstToken = this.average(
      allMetrics.map((m) => m.llmFirstToken).filter(Boolean)
    );
    const avgLlmComplete = this.average(allMetrics.map((m) => m.llmComplete).filter(Boolean));
    const avgTtsFirstAudio = this.average(
      allMetrics.map((m) => m.ttsFirstAudio).filter(Boolean)
    );
    const avgEndToEnd = this.average(allMetrics.map((m) => m.endToEnd).filter(Boolean));

    // Calculate percentiles for end-to-end latency
    const endToEndLatencies = allMetrics.map((m) => m.endToEnd).filter(Boolean) as number[];
    const p50EndToEnd = this.percentile(endToEndLatencies, 50);
    const p95EndToEnd = this.percentile(endToEndLatencies, 95);
    const p99EndToEnd = this.percentile(endToEndLatencies, 99);

    // Calculate error rate
    const totalErrors = Array.from(this.sessions.values()).reduce(
      (sum, s) => sum + s.errors.length,
      0
    );
    const totalMessages = allMetrics.length;
    const errorRate = totalMessages > 0 ? totalErrors / totalMessages : 0;

    // Average transcription confidence
    const avgTranscriptionConfidence = this.average(
      allMetrics.map((m) => m.transcriptionConfidence).filter(Boolean)
    );

    return {
      avgVadLatency,
      avgSttLatency,
      avgLlmFirstToken,
      avgLlmComplete,
      avgTtsFirstAudio,
      avgEndToEnd,
      p50EndToEnd,
      p95EndToEnd,
      p99EndToEnd,
      totalSessions: this.sessions.size,
      totalMessages,
      totalErrors,
      errorRate,
      avgTranscriptionConfidence,
    };
  }

  /**
   * Get session details
   */
  getSession(sessionId: string): VoiceSession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Get recent metrics
   */
  getRecentMetrics(count: number = 10): VoiceMetrics[] {
    return this.metricsBuffer.slice(-count);
  }

  /**
   * Get error summary
   */
  getErrorSummary(): {
    byComponent: Record<string, number>;
    bySeverity: Record<string, number>;
    recoveryRate: number;
  } {
    const allErrors = Array.from(this.sessions.values()).flatMap((s) => s.errors);

    const byComponent: Record<string, number> = {};
    const bySeverity: Record<string, number> = {};
    let recoveredCount = 0;

    for (const error of allErrors) {
      byComponent[error.component] = (byComponent[error.component] || 0) + 1;
      bySeverity[error.severity] = (bySeverity[error.severity] || 0) + 1;
      if (error.recovered) recoveredCount++;
    }

    const recoveryRate = allErrors.length > 0 ? recoveredCount / allErrors.length : 0;

    return { byComponent, bySeverity, recoveryRate };
  }

  /**
   * Export metrics for analysis
   */
  exportMetrics(): {
    sessions: VoiceSession[];
    stats: PerformanceStats;
    errors: VoiceError[];
  } {
    return {
      sessions: Array.from(this.sessions.values()),
      stats: this.getPerformanceStats(),
      errors: Array.from(this.sessions.values()).flatMap((s) => s.errors),
    };
  }

  /**
   * Clear all data
   */
  clear(): void {
    this.sessions.clear();
    this.metricsBuffer = [];
    this.currentSessionId = null;
    logger.info('[Metrics] All metrics cleared');
  }

  // Helper methods
  private average(numbers: (number | undefined)[]): number {
    const valid = numbers.filter((n): n is number => n !== undefined);
    if (valid.length === 0) return 0;
    return valid.reduce((sum, n) => sum + n, 0) / valid.length;
  }

  private percentile(numbers: number[], p: number): number {
    if (numbers.length === 0) return 0;
    const sorted = [...numbers].sort((a, b) => a - b);
    const index = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  private getEmptyStats(): PerformanceStats {
    return {
      avgVadLatency: 0,
      avgSttLatency: 0,
      avgLlmFirstToken: 0,
      avgLlmComplete: 0,
      avgTtsFirstAudio: 0,
      avgEndToEnd: 0,
      p50EndToEnd: 0,
      p95EndToEnd: 0,
      p99EndToEnd: 0,
      totalSessions: 0,
      totalMessages: 0,
      totalErrors: 0,
      errorRate: 0,
      avgTranscriptionConfidence: 0,
    };
  }
}

// Singleton instance
const metricsTracker = new VoiceMetricsTracker();

export { metricsTracker };

/**
 * Helper to generate session ID
 */
export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Format latency for display
 */
export function formatLatency(ms: number | undefined): string {
  if (ms === undefined) return '-';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Get latency rating
 */
export function getLatencyRating(
  ms: number | undefined
): 'excellent' | 'good' | 'fair' | 'poor' {
  if (ms === undefined) return 'poor';
  if (ms < 500) return 'excellent';
  if (ms < 1000) return 'good';
  if (ms < 2000) return 'fair';
  return 'poor';
}

/**
 * Get latency color for UI
 */
export function getLatencyColor(ms: number | undefined): string {
  const rating = getLatencyRating(ms);
  const colors = {
    excellent: 'text-green-600',
    good: 'text-blue-600',
    fair: 'text-yellow-600',
    poor: 'text-red-600',
  };
  return colors[rating];
}

/**
 * Track conversation cost (estimate)
 */
export function estimateConversationCost(metrics: VoiceMetrics): number {
  let cost = 0;

  // STT cost (if using Deepgram: ~$0.0043/min)
  if (metrics.sttTranscription) {
    const minutes = metrics.sttTranscription / 60000;
    cost += minutes * 0.0043;
  }

  // LLM cost (if using OpenAI: ~$0.002 per 1K tokens for GPT-3.5)
  if (metrics.tokenCount) {
    cost += (metrics.tokenCount / 1000) * 0.002;
  }

  // TTS cost (ElevenLabs: ~$0.30 per 1K characters)
  if (metrics.characterCount) {
    cost += (metrics.characterCount / 1000) * 0.3;
  }

  return cost;
}
