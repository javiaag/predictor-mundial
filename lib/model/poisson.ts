/**
 * Modelo base: distribucion de Poisson sobre goles esperados (xG).
 * A partir de lambda_home y lambda_away se construye una matriz de
 * probabilidad por marcador, de la que se derivan el resto de mercados
 * de goles (1X2, doble oportunidad, over/under, BTTS, marcador exacto,
 * clean sheet).
 */

export const MAX_GOALS = 15;

function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

export function poissonPmf(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return (Math.exp(-lambda) * lambda ** k) / factorial(k);
}

/** P(X <= k) para X ~ Poisson(lambda). */
export function poissonCdf(lambda: number, k: number): number {
  let cumulative = 0;
  for (let i = 0; i <= k; i++) cumulative += poissonPmf(lambda, i);
  return cumulative;
}

/** Matriz [golesLocal][golesVisitante] = probabilidad, asumiendo independencia. */
export function scoreMatrix(
  lambdaHome: number,
  lambdaAway: number,
  maxGoals: number = MAX_GOALS
): number[][] {
  const homeProbs: number[] = [];
  const awayProbs: number[] = [];
  for (let g = 0; g <= maxGoals; g++) {
    homeProbs.push(poissonPmf(lambdaHome, g));
    awayProbs.push(poissonPmf(lambdaAway, g));
  }

  return homeProbs.map((ph) => awayProbs.map((pa) => ph * pa));
}

export interface MatchOutcomeProbs {
  homeWin: number;
  draw: number;
  awayWin: number;
}

export function outcomeProbs(matrix: number[][]): MatchOutcomeProbs {
  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;

  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < matrix[h].length; a++) {
      const p = matrix[h][a];
      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;
    }
  }

  return { homeWin, draw, awayWin };
}

export interface DoubleChanceProbs {
  homeOrDraw: number;
  homeOrAway: number;
  drawOrAway: number;
}

export function doubleChanceProbs(outcome: MatchOutcomeProbs): DoubleChanceProbs {
  return {
    homeOrDraw: outcome.homeWin + outcome.draw,
    homeOrAway: outcome.homeWin + outcome.awayWin,
    drawOrAway: outcome.draw + outcome.awayWin,
  };
}

export interface OverUnderProbs {
  line: number;
  over: number;
  under: number;
}

/** Probabilidad de que el total de goles supere `line` (ej. 2.5). */
export function overUnderProbs(matrix: number[][], line: number): OverUnderProbs {
  let over = 0;
  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < matrix[h].length; a++) {
      if (h + a > line) over += matrix[h][a];
    }
  }
  return { line, over, under: 1 - over };
}

export interface BttsProbs {
  yes: number;
  no: number;
}

export function bttsProbs(matrix: number[][]): BttsProbs {
  let yes = 0;
  for (let h = 1; h < matrix.length; h++) {
    for (let a = 1; a < matrix[h].length; a++) {
      yes += matrix[h][a];
    }
  }
  return { yes, no: 1 - yes };
}

export interface Scoreline {
  home: number;
  away: number;
  prob: number;
}

export function topScorelines(matrix: number[][], topN = 5): Scoreline[] {
  const flat: Scoreline[] = [];
  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < matrix[h].length; a++) {
      flat.push({ home: h, away: a, prob: matrix[h][a] });
    }
  }
  return flat.sort((a, b) => b.prob - a.prob).slice(0, topN);
}

export interface CleanSheetProbs {
  home: number;
  away: number;
}

/** `home` = prob. de que el equipo local mantenga la porteria en cero (visitante anota 0). */
export function cleanSheetProbs(matrix: number[][]): CleanSheetProbs {
  let home = 0;
  let away = 0;
  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < matrix[h].length; a++) {
      if (a === 0) home += matrix[h][a];
      if (h === 0) away += matrix[h][a];
    }
  }
  return { home, away };
}
