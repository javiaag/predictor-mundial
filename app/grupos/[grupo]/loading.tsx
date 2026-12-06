import { Skeleton } from "@/components/ui/skeleton";
import {
  SkeletonBar,
  SkeletonFixtureRow,
  SkeletonSectionHeading,
} from "@/components/skeleton-pieces";

export default function Loading() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <SkeletonSectionHeading />
      <div className="mt-6 flex flex-col gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <Skeleton className="h-6 w-4" />
                <Skeleton className="h-4 w-32" />
              </div>
              <Skeleton className="h-3 w-16" />
            </div>
            <div className="mt-3 flex flex-col gap-2">
              <SkeletonBar />
              <SkeletonBar />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12">
        <SkeletonSectionHeading />
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonFixtureRow key={i} />
          ))}
        </div>
      </div>
    </main>
  );
}
