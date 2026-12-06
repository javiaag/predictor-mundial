import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonBar, SkeletonSectionHeading } from "@/components/skeleton-pieces";

export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <section className="border-b border-border pb-10">
        <Skeleton className="h-3 w-64" />
        <Skeleton className="mt-4 h-12 w-full max-w-xl sm:h-16" />
        <Skeleton className="mt-4 h-4 w-full max-w-2xl" />
        <Skeleton className="mt-2 h-4 w-2/3 max-w-2xl" />
        <Skeleton className="mt-6 h-3 w-48" />
        <div className="mt-8 flex flex-wrap items-end gap-8 border border-border bg-card p-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <SkeletonSectionHeading />
        <div className="mt-6 flex flex-col gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <SkeletonBar key={i} />
          ))}
        </div>
      </section>

      <section className="mb-10 mt-12">
        <SkeletonSectionHeading />
        <div className="mt-6 flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBar key={i} />
          ))}
        </div>
      </section>
    </main>
  );
}
