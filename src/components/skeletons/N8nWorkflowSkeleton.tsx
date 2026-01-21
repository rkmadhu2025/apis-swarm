import { Skeleton, SkeletonCircle, SkeletonBadge } from "./SkeletonCard";

export function N8nWorkflowSkeleton() {
  return (
    <div className="terminal-card animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SkeletonCircle size="sm" />
          <Skeleton className="h-4 w-24" />
        </div>
        <SkeletonBadge className="w-16" />
      </div>

      {/* Workflow steps */}
      <div className="p-4 space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <WorkflowStepSkeleton key={i} delay={i * 100} />
        ))}
      </div>

      {/* Footer metrics */}
      <div className="p-4 border-t border-border grid grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="text-center space-y-1">
            <Skeleton className="h-5 w-10 mx-auto" />
            <Skeleton className="h-3 w-16 mx-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

function WorkflowStepSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div 
      className="flex items-center gap-3 p-2 bg-muted/20 rounded-lg"
      style={{ animationDelay: `${delay}ms` }}
    >
      <Skeleton className="w-8 h-8 rounded-lg" />
      <div className="flex-1 space-y-1">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
      <SkeletonBadge className="w-12" />
    </div>
  );
}
