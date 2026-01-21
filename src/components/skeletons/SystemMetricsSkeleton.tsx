import { Skeleton, SkeletonText, SkeletonCircle } from "./SkeletonCard";
import { cn } from "@/lib/utils";

export function SystemMetricsSkeleton() {
  return (
    <div className="terminal-card p-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <SkeletonCircle size="sm" />
        <Skeleton className="h-4 w-24" />
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {[0, 1].map((i) => (
          <div key={i} className="p-3 bg-muted/30 rounded-lg">
            <div className="flex items-center gap-2 mb-1">
              <SkeletonCircle size="sm" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-7 w-14 mb-1" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>

      {/* Status indicators */}
      <div className="space-y-2">
        {[0, 1, 2, 3].map((i) => (
          <StatusIndicatorSkeleton key={i} delay={i * 100} />
        ))}
      </div>
    </div>
  );
}

function StatusIndicatorSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div 
      className="flex items-center justify-between py-2 px-3 bg-muted/30 rounded-lg"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-2">
        <Skeleton className="w-2 h-2 rounded-full" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-3 w-10 font-mono" />
    </div>
  );
}
