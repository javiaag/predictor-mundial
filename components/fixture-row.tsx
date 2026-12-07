import Link from "next/link";
import type { Fixture, Team } from "@/lib/data/types";
import type { StoredPrediction } from "@/lib/db/repository";
import { FixtureStatusBadge } from "@/components/fixture-status-badge";
import { VerdictBadge } from "@/components/verdict-badge";
import { evaluateMatch, OUTCOME_LABELS } from "@/lib/evaluation/match";
import {
  formatDateTime,
  formatFinalScore,
  formatFixtureStage,
  formatPercent,
} from "@/lib/ui/format";

interface FixtureRowProps {
  fixture: Fixture;
  home?: Team;
  away?: Team;
  prediction: StoredPrediction | null;
}

/**
 * Fila de partido: jornada o ronda, estado y fecha a la izquierda; a la
 * derecha, prediccion previa frente a resultado real con su veredicto.
 */
export function FixtureRow({ fixture, home, away, prediction }: FixtureRowProps) {
  const isFinished =
    fixture.status === "finished" &&
    fixture.homeGoals !== null &&
    fixture.awayGoals !== null;
  const evaluation = evaluateMatch(fixture, prediction);

  return (
    <Link
      href={`/partidos/${fixture.id}`}
      className="flex flex-wrap items-center justify-between gap-3 border border-border bg-card p-4 transition-colors hover:border-primary"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-data text-xs text-muted-foreground">
            {fixture.matchday ? `J${fixture.matchday}` : formatFixtureStage(fixture.stage)}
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
        <div className="flex flex-col items-end gap-1.5 font-data text-xs sm:text-sm">
          <p>
            {evaluation && (
              <span className="text-muted-foreground">
                Predicción {evaluation.predictedScoreline.home}-
                {evaluation.predictedScoreline.away} ·{" "}
              </span>
            )}
            Resultado {formatFinalScore(fixture)}
          </p>
          {evaluation ? (
            <div className="flex gap-1.5">
              <VerdictBadge
                hit={evaluation.outcomeHit}
                label="1X2"
                title={`Resultado más probable según el modelo: ${OUTCOME_LABELS[evaluation.predictedOutcome]}. Ocurrió: ${OUTCOME_LABELS[evaluation.actualOutcome]}.`}
              />
              <VerdictBadge
                hit={evaluation.exactHit}
                label="Exacto"
                title="¿Acertó el marcador exacto más probable?"
              />
            </div>
          ) : (
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Sin predicción guardada
            </span>
          )}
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
        <span className="text-xs text-muted-foreground">Sin predicción</span>
      )}
    </Link>
  );
}
