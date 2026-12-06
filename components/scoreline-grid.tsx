import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/ui/format";
import type { Scoreline } from "@/lib/model/poisson";

/** Top-N marcadores exactos como tiles, el mas probable resaltado en el acento. */
export function ScorelineGrid({ scorelines }: { scorelines: Scoreline[] }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {scorelines.map((s, i) => (
        <div
          key={`${s.home}-${s.away}`}
          className={cn(
            "border border-border p-3 text-center",
            i === 0 && "border-primary"
          )}
        >
          <p className="font-data text-2xl sm:text-3xl">
            {s.home}-{s.away}
          </p>
          <p className="font-data mt-1 text-xs text-muted-foreground">
            {formatPercent(s.prob)}
          </p>
        </div>
      ))}
    </div>
  );
}
