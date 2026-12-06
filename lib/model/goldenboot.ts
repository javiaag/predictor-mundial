import { poissonSample } from "./montecarlo";
import type { TournamentProbabilities } from "./montecarlo";

export interface GoldenBootCandidate {
  playerId: number;
  name: string;
  teamId: number;
  /** Goles esperados de este jugador en todo el torneo. */
  expectedGoals: number;
}

export interface GoldenBootResult extends GoldenBootCandidate {
  /** Probabilidad de terminar como (co)maximo goleador del torneo. */
  winProb: number;
}

/**
 * Numero esperado de partidos que juega un equipo en el torneo: los 3 de
 * fase de grupos siempre se juegan, mas un partido adicional por cada ronda
 * eliminatoria a la que tenga probabilidad de llegar.
 */
export function expectedTournamentMatches(probs: TournamentProbabilities): number {
  return (
    3 +
    probs.round32Prob +
    probs.round16Prob +
    probs.quarterfinalProb +
    probs.semifinalProb +
    probs.finalProb
  );
}

/**
 * Estima los goles esperados de un jugador en el torneo repartiendo el
 * promedio de goles del equipo (lambda vs un rival promedio) segun su
 * participacion historica (goles por 90), escalado por partidos esperados.
 */
export function estimatePlayerExpectedGoals(params: {
  playerGoalsPer90: number;
  teamTotalGoalsPer90: number;
  teamAvgLambda: number;
  expectedMatches: number;
}): number {
  const { playerGoalsPer90, teamTotalGoalsPer90, teamAvgLambda, expectedMatches } = params;
  if (teamTotalGoalsPer90 <= 0) return 0;

  const share = playerGoalsPer90 / teamTotalGoalsPer90;
  return share * teamAvgLambda * expectedMatches;
}

/**
 * Simula `iterations` torneos: en cada uno, cada candidato anota
 * Poisson(expectedGoals) goles y se reparte la probabilidad de "Bota de Oro"
 * entre quienes empaten en el maximo.
 */
export function simulateGoldenBoot(
  candidates: GoldenBootCandidate[],
  iterations = 10000,
  rng: () => number = Math.random
): GoldenBootResult[] {
  if (candidates.length === 0) return [];

  const wins = new Map<number, number>(candidates.map((c) => [c.playerId, 0]));

  for (let iter = 0; iter < iterations; iter++) {
    let best = -1;
    let bestIds: number[] = [];

    for (const c of candidates) {
      const goals = poissonSample(c.expectedGoals, rng);
      if (goals > best) {
        best = goals;
        bestIds = [c.playerId];
      } else if (goals === best) {
        bestIds.push(c.playerId);
      }
    }

    const share = 1 / bestIds.length;
    for (const id of bestIds) wins.set(id, wins.get(id)! + share);
  }

  return candidates.map((c) => ({
    ...c,
    winProb: wins.get(c.playerId)! / iterations,
  }));
}
