import type { Fixture } from "@/lib/data/types";
import type { Scoreline } from "@/lib/model/poisson";

/** Resultado 1X2: gana local, empate, gana visitante. */
export type Outcome = "home" | "draw" | "away";

export const OUTCOME_LABELS: Record<Outcome, string> = {
  home: "victoria local",
  draw: "empate",
  away: "victoria visitante",
};

export interface OutcomeProbs {
  homeWin: number;
  draw: number;
  awayWin: number;
}

/** Lo minimo de una prediccion guardada que hace falta para evaluarla. */
export interface EvaluablePrediction {
  outcome: OutcomeProbs;
  topScorelines: Scoreline[];
}

export interface MatchEvaluation {
  predictedOutcome: Outcome;
  actualOutcome: Outcome;
  outcomeHit: boolean;
  /** Probabilidad que el modelo dio al resultado 1X2 que ocurrio. */
  probOfActualOutcome: number;
  /** Marcador mas probable segun el modelo. */
  predictedScoreline: Scoreline;
  /** Marcador real a los 90 minutos. */
  actualScoreline: { home: number; away: number };
  exactHit: boolean;
  /** Posicion (1 a 5) del marcador real en el top 5 del modelo, o null. */
  actualScorelineRank: number | null;
}

export function outcomeOf(home: number, away: number): Outcome {
  if (home > away) return "home";
  if (home < away) return "away";
  return "draw";
}

export function probOf(probs: OutcomeProbs, outcome: Outcome): number {
  if (outcome === "home") return probs.homeWin;
  if (outcome === "away") return probs.awayWin;
  return probs.draw;
}

/** El resultado 1X2 con mayor probabilidad (en empate de probabilidades: local, empate, visitante). */
export function mostLikelyOutcome(probs: OutcomeProbs): Outcome {
  const ordered: Outcome[] = ["home", "draw", "away"];
  return ordered.reduce((best, o) => (probOf(probs, o) > probOf(probs, best) ? o : best));
}

/**
 * Marcador a los 90 minutos. Es la referencia para evaluar 1X2 y marcador
 * exacto, porque el modelo de Poisson predice el tiempo reglamentario.
 */
export function regularTimeScore(fixture: Fixture): { home: number; away: number } | null {
  if (fixture.result) return fixture.result.regularTime;
  if (fixture.homeGoals === null || fixture.awayGoals === null) return null;
  return { home: fixture.homeGoals, away: fixture.awayGoals };
}

/** Compara la prediccion previa con el resultado real. Null si falta alguno de los dos. */
export function evaluateMatch(
  fixture: Fixture,
  prediction: EvaluablePrediction | null
): MatchEvaluation | null {
  const actual = regularTimeScore(fixture);
  if (!prediction || !actual || fixture.status !== "finished") return null;
  const predictedScoreline = prediction.topScorelines[0];
  if (!predictedScoreline) return null;

  const predictedOutcome = mostLikelyOutcome(prediction.outcome);
  const actualOutcome = outcomeOf(actual.home, actual.away);
  const rankIndex = prediction.topScorelines.findIndex(
    (s) => s.home === actual.home && s.away === actual.away
  );

  return {
    predictedOutcome,
    actualOutcome,
    outcomeHit: predictedOutcome === actualOutcome,
    probOfActualOutcome: probOf(prediction.outcome, actualOutcome),
    predictedScoreline,
    actualScoreline: actual,
    exactHit: rankIndex === 0,
    actualScorelineRank: rankIndex === -1 ? null : rankIndex + 1,
  };
}
