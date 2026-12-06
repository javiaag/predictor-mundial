import { poissonCdf } from "./poisson";

export interface CornersProjection {
  expectedTotalCorners: number;
  /** Linea dinamica (siempre x.5) centrada en el valor esperado. */
  line: number;
  over: number;
  under: number;
}

/** Promedio historico de corners totales por partido de Mundial. */
const BASE_CORNERS = 10;

/** Suma de lambdas de referencia (2 x BASE_GOALS de lib/model/lambda.ts). */
const REFERENCE_TOTAL_GOALS = 2.7;

/**
 * Proyecta corners totales a partir de los goles esperados del partido:
 * partidos mas ofensivos (lambdas altas) generan mas llegadas y corners.
 */
export function projectCorners(
  lambdaHome: number,
  lambdaAway: number
): CornersProjection {
  const totalLambdaGoals = lambdaHome + lambdaAway;
  const expectedTotalCorners =
    BASE_CORNERS * (totalLambdaGoals / REFERENCE_TOTAL_GOALS);

  const line = Math.floor(expectedTotalCorners) + 0.5;
  const over = 1 - poissonCdf(expectedTotalCorners, Math.floor(line));

  return { expectedTotalCorners, line, over, under: 1 - over };
}
