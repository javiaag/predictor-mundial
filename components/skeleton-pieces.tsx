import { Skeleton } from "@/components/ui/skeleton";

/** Imita SectionHeading: titulo + descripcion opcional sobre el borde inferior. */
export function SkeletonSectionHeading({
  withDescription = true,
}: {
  withDescription?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-2">
      <Skeleton className="h-5 w-40" />
      {withDescription && <Skeleton className="h-3 w-32" />}
    </div>
  );
}

/** Imita ProbabilityBar: label + barra + porcentaje. */
export function SkeletonBar() {
  return (
    <div className="flex items-center gap-3">
      <Skeleton className="h-3 w-28 sm:w-40" />
      <Skeleton className="h-2 flex-1" />
      <Skeleton className="h-4 w-14" />
    </div>
  );
}

/** Imita FixtureRow: jornada/estado/fecha + equipos + prediccion o resultado. */
export function SkeletonFixtureRow() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-card p-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-4 w-48" />
      </div>
      <Skeleton className="h-4 w-32" />
    </div>
  );
}
