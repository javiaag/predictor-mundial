import { poissonCdf } from "./poisson";

export type MatchStage = "group" | "knockout";

export interface CardsProjection {
  expectedTotalCards: number;
  expectedYellowCards: number;
  overUnder: { line: number; over: number; under: number };
  redCardProb: number;
}

/** Promedio historico de tarjetas (amarillas + rojas) por partido en fase de grupos. */
const BASE_CARDS_GROUP = 3.6;

/** Los cruces eliminatorios suelen tener mas friccion y mas tarjetas. */
const BASE_CARDS_KNOCKOUT = 4.3;

/** Probabilidad base de que haya al menos una tarjeta roja en el partido. */
const RED_CARD_BASE_PROB = 0.06;

/** Cuanto sube la intensidad (tarjetas) un partido muy parejo (alta prob. de empate). */
const DRAW_INTENSITY_WEIGHT = 0.25;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Proyecta el total de tarjetas de un partido. La "intensidad" sube con la
 * fase (eliminatoria > grupos) y con partidos parejos (mayor prob. de empate).
 */
export function projectCards(params: {
  stage: MatchStage;
  drawProb: number;
  cardsLine?: number;
}): CardsProjection {
  const { stage, drawProb, cardsLine = 3.5 } = params;

  const base = stage === "knockout" ? BASE_CARDS_KNOCKOUT : BASE_CARDS_GROUP;
  const intensity = 1 + drawProb * DRAW_INTENSITY_WEIGHT;
  const expectedTotalCards = base * intensity;

  const lineFloor = Math.floor(cardsLine);
  const over = 1 - poissonCdf(expectedTotalCards, lineFloor);

  return {
    expectedTotalCards,
    expectedYellowCards: expectedTotalCards * 0.93,
    overUnder: { line: cardsLine, over, under: 1 - over },
    redCardProb: clamp(RED_CARD_BASE_PROB * intensity, 0, 0.35),
  };
}
