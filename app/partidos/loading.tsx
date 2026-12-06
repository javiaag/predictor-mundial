import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonFixtureRow, SkeletonSectionHeading } from "@/components/skeleton-pieces";

export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <SkeletonSectionHeading />
      <div className="mt-8 flex flex-col gap-10">
        {Array.from({ length: 3 }).map((_, i) => (
          <section key={i}>
            <Skeleton className="h-3 w-24" />
            <div className="mt-4 flex flex-col gap-2">
              {Array.from({ length: 6 }).map((_, j) => (
                <SkeletonFixtureRow key={j} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
