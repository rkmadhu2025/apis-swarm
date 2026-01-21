import { Skeleton, SkeletonCircle, SkeletonText, SkeletonBadge } from "./SkeletonCard";

export function CapabilityCardSkeleton() {
  return (
    <div className="premium-card p-6 animate-fade-in">
      <div className="flex items-start gap-5">
        {/* Icon */}
        <Skeleton className="w-14 h-14 rounded-2xl flex-shrink-0" />
        
        <div className="flex-1 min-w-0 space-y-3">
          {/* Title */}
          <Skeleton className="h-6 w-40" />
          
          {/* Description */}
          <SkeletonText lines={2} />
          
          {/* Tool badges */}
          <div className="flex flex-wrap gap-2 pt-1">
            {[0, 1, 2, 3].map((i) => (
              <SkeletonBadge 
                key={i} 
                className="w-20 h-7 rounded-lg"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CapabilityCardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ animationDelay: `${i * 150}ms` }}>
          <CapabilityCardSkeleton />
        </div>
      ))}
    </div>
  );
}
