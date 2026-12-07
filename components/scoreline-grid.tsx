import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/ui/format";
import type { Scoreline } from "@/lib/model/poisson";

interface ScorelineGridProps {
  scorelines: Scoreline[];
  /** Marcador real a los 90 minutos: si esta en el top, se marca como "Real". */
  actual?: { home: number; away: number } | null;
}

/** Top-N marcadores exactos como tiles, el mas probable resaltado en el acento. */
export function ScorelineGrid({ scorelines, actual }: ScorelineGridProps) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {scorelines.map((s, i) => {
        const isActual = actual?.home === s.home && actual?.away === s.away;
        return (
          <div
            key={`${s.home}-${s.away}`}
            className={cn(
              "border border-border p-3 text-center",
              i === 0 && "border-primary",
              isActual && "bg-primary/10"
            )}
          >
            <p className="font-data text-2xl sm:text-3xl">
              {s.home}-{s.away}
            </p>
            <p className="font-data mt-1 text-xs text-muted-foreground">
              {formatPercent(s.prob)}
            </p>
            {isActual && (
              <p className="font-data mt-1 text-[10px] uppercase tracking-widest text-primary">
                Real
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
