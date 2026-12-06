import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonSectionHeading } from "@/components/skeleton-pieces";

export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <SkeletonSectionHeading withDescription={false} />
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="border border-border bg-card p-4">
            <Skeleton className="h-3 w-20" />
            <div className="mt-3 flex flex-col gap-2">
              {Array.from({ length: 4 }).map((_, j) => (
                <Skeleton key={j} className="h-3.5 w-full max-w-40" />
              ))}
            </div>
            <Skeleton className="mt-4 h-2 w-full" />
          </div>
        ))}
      </div>
    </main>
  );
}
