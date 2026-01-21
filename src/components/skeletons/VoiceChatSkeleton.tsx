import { Skeleton, SkeletonCircle, SkeletonText, SkeletonBadge } from "./SkeletonCard";

export function VoiceChatSkeleton() {
  return (
    <div className="terminal-card flex flex-col h-full animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <SkeletonCircle size="sm" />
            <Skeleton className="h-5 w-36" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBadge className="w-16" />
            <SkeletonBadge className="w-20" />
          </div>
        </div>
        <Skeleton className="h-3 w-48" />
      </div>

      {/* Messages area */}
      <div className="flex-1 p-4 space-y-4 overflow-hidden">
        {[0, 1, 2].map((i) => (
          <MessageSkeleton key={i} isAssistant={i % 2 === 0} delay={i * 200} />
        ))}
      </div>

      {/* Input area */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3">
          <Skeleton className="flex-1 h-10 rounded-lg" />
          <Skeleton className="w-10 h-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

function MessageSkeleton({ isAssistant, delay = 0 }: { isAssistant: boolean; delay?: number }) {
  return (
    <div 
      className={`flex gap-3 p-4 rounded-lg ${isAssistant ? "bg-muted/20" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <SkeletonCircle size="md" className="flex-shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <Skeleton className="h-3 w-16" />
        <SkeletonText lines={isAssistant ? 3 : 1} />
      </div>
    </div>
  );
}
