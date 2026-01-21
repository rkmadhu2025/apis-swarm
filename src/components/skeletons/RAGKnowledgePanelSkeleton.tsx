import { Skeleton, SkeletonCircle, SkeletonText } from "./SkeletonCard";

export function RAGKnowledgePanelSkeleton() {
  return (
    <div className="terminal-card animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <SkeletonCircle size="sm" />
            <Skeleton className="h-5 w-40" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        
        {/* Search */}
        <Skeleton className="h-10 w-full rounded-lg mb-3" />
        
        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-8 w-24 rounded-lg flex-shrink-0" />
          ))}
        </div>
      </div>

      {/* Knowledge chunks */}
      <div className="p-4 space-y-3 max-h-[400px]">
        {[0, 1, 2, 3].map((i) => (
          <KnowledgeChunkSkeleton key={i} delay={i * 100} />
        ))}
      </div>
    </div>
  );
}

function KnowledgeChunkSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div 
      className="p-4 bg-muted/20 rounded-lg"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <SkeletonCircle size="md" className="flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-48" />
          <SkeletonText lines={2} />
          <div className="flex gap-2 pt-1">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-5 w-16 rounded-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
