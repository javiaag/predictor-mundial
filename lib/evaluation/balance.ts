import type { Fixture, Team } from "@/lib/data/types";
import {
  evaluateMatch,
  outcomeOf,
  probOf,
  regularTimeScore,
  type EvaluablePrediction,
  type MatchEvaluation,
  type Outcome,
  type OutcomeProbs,
} from "./match";

/**
 * Balance del modelo sobre los partidos con prediccion previa guardada
 * (los 72 de la fase de grupos). Todo se mide sobre el marcador a los 90'.
 */

const OUTCOMES: Outcome[] = ["home", "draw", "away"];

function probsAsArray(p: OutcomeProbs): [number, number, number] {
  return [p.homeWin, p.draw, p.awayWin];
}

/**
 * Brier score del 1X2: suma de (probabilidad - realidad)^2 en los tres
 * resultados. 0 es perfecto; 2 es lo peor posible (100 % a algo que no paso).
 */
export function brierScore(probs: OutcomeProbs, actual: Outcome): number {
  const p = probsAsArray(probs);
  return OUTCOMES.reduce((sum, o, i) => {
    const hit = o === actual ? 1 : 0;
    return sum + (p[i] - hit) ** 2;
  }, 0);
}

/** Referencia "gana siempre el mejor del ranking FIFA": 100 % a ese equipo. */
export function fifaBaselineProbs(home: Team, away: Team): OutcomeProbs {
  const homeBetter = (home.fifaRank ?? Infinity) < (away.fifaRank ?? Infinity);
  return homeBetter
    ? { homeWin: 1, draw: 0, awayWin: 0 }
    : { homeWin: 0, draw: 0, awayWin: 1 };
}

/** Referencia "no se nada": un tercio a cada resultado. */
export const UNIFORM_PROBS: OutcomeProbs = { homeWin: 1 / 3, draw: 1 / 3, awayWin: 1 / 3 };

export interface EvaluatedMatch {
  fixture: Fixture;
  evaluation: MatchEvaluation;
  modelProbs: OutcomeProbs;
  fifaProbs: OutcomeProbs;
  /** El favorito FIFA gano el partido (a los 90'). */
  fifaHit: boolean;
  brierModel: number;
  brierFifa: number;
  brierUniform: number;
}

export interface CalibrationBin {
  /** Limites del tramo de probabilidad prevista, [from, to). El ultimo incluye 1. */
  from: number;
  to: number;
  /** Numero de probabilidades (3 por partido) que caen en el tramo. */
  count: number;
  /** Media de la probabilidad prevista dentro del tramo. */
  meanPredicted: number;
  /** Fraccion de esas probabilidades cuyo resultado ocurrio. */
  observed: number;
}

export interface BalanceSummary {
  matches: EvaluatedMatch[];
  total: number;
  outcomeHits: number;
  exactHits: number;
  /** Partidos cuyo marcador real estaba en el top 5 del modelo. */
  top5Hits: number;
  fifaHits: number;
  drawsActual: number;
  brier: { model: number; fifa: number; uniform: number };
  calibration: CalibrationBin[];
}

export function evaluateAll(
  fixtures: Fixture[],
  predictionsByFixture: Map<number, EvaluablePrediction>,
  teamsById: Map<number, Team>
): EvaluatedMatch[] {
  const out: EvaluatedMatch[] = [];
  for (const fixture of fixtures) {
    const prediction = predictionsByFixture.get(fixture.id) ?? null;
    const evaluation = evaluateMatch(fixture, prediction);
    const home = fixture.homeTeamId !== null ? teamsById.get(fixture.homeTeamId) : undefined;
    const away = fixture.awayTeamId !== null ? teamsById.get(fixture.awayTeamId) : undefined;
    const score = regularTimeScore(fixture);
    if (!evaluation || !prediction || !home || !away || !score) continue;

    const actual = outcomeOf(score.home, score.away);
    const fifaProbs = fifaBaselineProbs(home, away);
    out.push({
      fixture,
      evaluation,
      modelProbs: prediction.outcome,
      fifaProbs,
      fifaHit: probOf(fifaProbs, actual) === 1,
      brierModel: brierScore(prediction.outcome, actual),
      brierFifa: brierScore(fifaProbs, actual),
      brierUniform: brierScore(UNIFORM_PROBS, actual),
    });
  }
  return out;
}

/**
 * Calibracion: cada partido aporta sus tres probabilidades (1, X y 2).
 * Se agrupan por tramos y se compara la media prevista con lo que paso.
 */
export function calibrationBins(matches: EvaluatedMatch[], binCount = 5): CalibrationBin[] {
  const bins = Array.from({ length: binCount }, (_, i) => ({
    from: i / binCount,
    to: (i + 1) / binCount,
    count: 0,
    sumPredicted: 0,
    hits: 0,
  }));
  for (const m of matches) {
    const p = probsAsArray(m.modelProbs);
    OUTCOMES.forEach((o, i) => {
      const idx = Math.min(binCount - 1, Math.floor(p[i] * binCount));
      const bin = bins[idx];
      bin.count += 1;
      bin.sumPredicted += p[i];
      if (o === m.evaluation.actualOutcome) bin.hits += 1;
    });
  }
  return bins.map((b) => ({
    from: b.from,
    to: b.to,
    count: b.count,
    meanPredicted: b.count ? b.sumPredicted / b.count : 0,
    observed: b.count ? b.hits / b.count : 0,
  }));
}

function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export function summarize(matches: EvaluatedMatch[]): BalanceSummary {
  return {
    matches,
    total: matches.length,
    outcomeHits: matches.filter((m) => m.evaluation.outcomeHit).length,
    exactHits: matches.filter((m) => m.evaluation.exactHit).length,
    top5Hits: matches.filter((m) => m.evaluation.actualScorelineRank !== null).length,
    fifaHits: matches.filter((m) => m.fifaHit).length,
    drawsActual: matches.filter((m) => m.evaluation.actualOutcome === "draw").length,
    brier: {
      model: mean(matches.map((m) => m.brierModel)),
      fifa: mean(matches.map((m) => m.brierFifa)),
      uniform: mean(matches.map((m) => m.brierUniform)),
    },
    calibration: calibrationBins(matches),
  };
}
