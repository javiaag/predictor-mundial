import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonBar, SkeletonSectionHeading } from "@/components/skeleton-pieces";

export default function Loading() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="border-b border-border pb-6">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-3 w-56" />
        <Skeleton className="mt-3 h-10 w-full max-w-md sm:h-14" />
        <div className="mt-6 flex flex-wrap gap-8">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-9 w-16" />
              <Skeleton className="h-3 w-24" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-12 pb-16">
        {Array.from({ length: 3 }).map((_, i) => (
          <section key={i}>
            <SkeletonSectionHeading withDescription={false} />
            <div className="mt-6 flex flex-col gap-3">
              {Array.from({ length: 3 }).map((_, j) => (
                <SkeletonBar key={j} />
              ))}
            </div>
          </section>
        ))}

        <section>
          <SkeletonSectionHeading />
          <div className="mt-6 grid grid-cols-5 gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="border border-border p-3">
                <Skeleton className="h-7 w-full" />
                <Skeleton className="mt-2 h-3 w-2/3" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
