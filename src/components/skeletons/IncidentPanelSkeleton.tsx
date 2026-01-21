import { Skeleton, SkeletonCircle, SkeletonBadge } from "./SkeletonCard";

export function IncidentPanelSkeleton() {
  return (
    <div className="terminal-card animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <SkeletonBadge className="w-14" />
      </div>

      {/* Incident items */}
      <div className="divide-y divide-border">
        {[0, 1, 2].map((i) => (
          <IncidentItemSkeleton key={i} delay={i * 150} />
        ))}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <Skeleton className="h-4 w-32 mx-auto" />
      </div>
    </div>
  );
}

function IncidentItemSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div 
      className="p-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <SkeletonCircle size="sm" className="mt-0.5" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-16 font-mono" />
            <SkeletonBadge className="w-20" />
          </div>
          <Skeleton className="h-4 w-full max-w-[250px]" />
          <div className="flex items-center gap-1">
            <Skeleton className="w-3 h-3 rounded-full" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      </div>
    </div>
  );
}
