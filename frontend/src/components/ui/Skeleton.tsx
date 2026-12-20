export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton-shimmer rounded-[8px] ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="surface-card p-5 space-y-3">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-3.5 w-32" />
    </div>
  );
}
