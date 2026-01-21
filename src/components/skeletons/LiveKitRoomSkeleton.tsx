import { Skeleton, SkeletonCircle, SkeletonText, SkeletonBadge } from "./SkeletonCard";

export function LiveKitRoomSkeleton() {
  return (
    <div className="terminal-card animate-fade-in">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <SkeletonCircle size="sm" />
            <Skeleton className="h-5 w-32" />
          </div>
          <SkeletonBadge className="w-20" />
        </div>
        <Skeleton className="h-3 w-full max-w-[280px]" />
      </div>

      {/* Controls */}
      <div className="p-4 space-y-4">
        {/* Settings */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-32 rounded-lg" />
        </div>
        
        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
        </div>
        
        {/* Status */}
        <div className="flex items-center gap-2 p-3 bg-muted/20 rounded-lg">
          <Skeleton className="w-3 h-3 rounded-full" />
          <Skeleton className="h-3 w-48" />
        </div>
      </div>
    </div>
  );
}
