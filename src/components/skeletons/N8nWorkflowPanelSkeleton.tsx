import { Skeleton, SkeletonCircle, SkeletonBadge } from "./SkeletonCard";

export function N8nWorkflowPanelSkeleton() {
  return (
    <div className="terminal-card animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <SkeletonCircle size="sm" />
            <Skeleton className="h-5 w-32" />
          </div>
          <SkeletonBadge className="w-24" />
        </div>
        
        {/* Search */}
        <Skeleton className="h-10 w-full rounded-lg mb-3" />
        
        {/* Category tabs */}
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-8 w-20 rounded-lg" />
          ))}
        </div>
      </div>

      {/* Workflow cards */}
      <div className="p-4 space-y-3">
        {[0, 1, 2].map((i) => (
          <WorkflowCardSkeleton key={i} delay={i * 100} />
        ))}
      </div>

      {/* Recent executions */}
      <div className="p-4 border-t border-border">
        <Skeleton className="h-4 w-28 mb-3" />
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center justify-between p-2 bg-muted/20 rounded-lg">
              <div className="flex items-center gap-2">
                <Skeleton className="w-2 h-2 rounded-full" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-3 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WorkflowCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div 
      className="p-4 bg-muted/20 rounded-lg"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-36" />
            <SkeletonBadge className="w-16" />
          </div>
          <Skeleton className="h-3 w-full max-w-[200px]" />
          <div className="flex gap-2">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-5 w-14 rounded-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
