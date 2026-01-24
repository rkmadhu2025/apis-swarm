import { onCLS, onINP, onLCP, onFCP, onTTFB, Metric } from 'web-vitals';
import { logger } from './logger';

export function reportWebVitals(onPerfEntry?: (metric: Metric) => void) {
  if (onPerfEntry && onPerfEntry instanceof Function) {
    onCLS(onPerfEntry);
    onINP(onPerfEntry);
    onFCP(onPerfEntry);
    onLCP(onPerfEntry);
    onTTFB(onPerfEntry);
  }
}

// Log performance metrics
export function initPerformanceMonitoring() {
  const logMetric = (metric: Metric) => {
    logger.info(`[Performance] ${metric.name}: ${Math.round(metric.value * 100) / 100}ms`, {
      metricId: metric.id,
      rating: metric.rating,
    });
  };

  reportWebVitals(logMetric);
}
