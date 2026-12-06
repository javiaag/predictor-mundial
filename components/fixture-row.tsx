import Link from "next/link";
import type { Fixture, Team } from "@/lib/data/types";
import type { StoredPrediction } from "@/lib/db/repository";
import { FixtureStatusBadge } from "@/components/fixture-status-badge";
import { formatDateTime, formatPercent } from "@/lib/ui/format";

interface FixtureRowProps {
  fixture: Fixture;
  home?: Team;
  away?: Team;
  prediction: StoredPrediction | null;
}

/** Fila de partido: jornada, estado y fecha a la izquierda; prediccion o resultado a la derecha. */
export function FixtureRow({ fixture, home, away, prediction }: FixtureRowProps) {
  const isFinished =
    fixture.status === "finished" &&
    fixture.homeGoals !== null &&
    fixture.awayGoals !== null;
  const topScoreline = prediction?.topScorelines?.[0];

  return (
    <Link
      href={`/partidos/${fixture.id}`}
      className="flex flex-wrap items-center justify-between gap-3 border border-border bg-card p-4 transition-colors hover:border-primary"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-data text-xs text-muted-foreground">
            J{fixture.matchday}
          </span>
          <FixtureStatusBadge status={fixture.status} />
          {fixture.kickoffAt && (
            <span className="font-data text-[10px] text-muted-foreground">
              {formatDateTime(fixture.kickoffAt)}
            </span>
          )}
        </div>
        <span className="text-sm font-semibold sm:text-base">
          {home?.name ?? "?"}{" "}
          <span className="text-muted-foreground">vs</span>{" "}
          {away?.name ?? "?"}
        </span>
      </div>
      {isFinished ? (
        <div className="font-data text-right text-xs sm:text-sm">
          {topScoreline && (
            <p className="text-muted-foreground">
              Prediccion: {topScoreline.home}-{topScoreline.away}
            </p>
          )}
          <p>
            Resultado: {fixture.homeGoals}-{fixture.awayGoals}
          </p>
        </div>
      ) : prediction ? (
        <div className="flex gap-4 font-data text-xs sm:text-sm">
          <span>1: {formatPercent(prediction.outcome.homeWin)}</span>
          <span className="text-muted-foreground">
            X: {formatPercent(prediction.outcome.draw)}
          </span>
          <span>2: {formatPercent(prediction.outcome.awayWin)}</span>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">Sin prediccion</span>
      )}
    </Link>
  );
}
