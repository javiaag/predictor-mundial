import { describe, expect, it } from "vitest";
import type { Fixture, Team } from "@/lib/data/types";
import {
  UNIFORM_PROBS,
  brierScore,
  calibrationBins,
  evaluateAll,
  fifaBaselineProbs,
  summarize,
} from "./balance";

function team(id: number, fifaRank: number): Team {
  return {
    id,
    name: `T${id}`,
    code: `T${id}`,
    confederation: "UEFA",
    groupName: "A",
    fifaRank,
    isHost: false,
    apiFootballId: null,
    attackRating: null,
    defenseRating: null,
    formRating: null,
    updatedAt: null,
  };
}

function fixture(id: number, homeGoals: number, awayGoals: number): Fixture {
  return {
    id,
    apiFootballId: null,
    stage: "group",
    groupName: "A",
    matchday: 1,
    homeTeamId: 1,
    awayTeamId: 2,
    venue: null,
    kickoffAt: null,
    status: "finished",
    homeGoals,
    awayGoals,
    updatedAt: null,
  };
}

const prediction = {
  outcome: { homeWin: 0.6, draw: 0.25, awayWin: 0.15 },
  topScorelines: [{ home: 1, away: 0, prob: 0.12 }],
};

describe("brierScore", () => {
  it("vale 0 si se acierta con certeza y 2 si se falla con certeza", () => {
    expect(brierScore({ homeWin: 1, draw: 0, awayWin: 0 }, "home")).toBe(0);
    expect(brierScore({ homeWin: 1, draw: 0, awayWin: 0 }, "draw")).toBe(2);
  });

  it("calcula el ejemplo de la pagina", () => {
    expect(brierScore(prediction.outcome, "home")).toBeCloseTo(0.245, 6);
  });

  it("la referencia del 33 % siempre vale 2/3", () => {
    expect(brierScore(UNIFORM_PROBS, "home")).toBeCloseTo(2 / 3, 9);
    expect(brierScore(UNIFORM_PROBS, "draw")).toBeCloseTo(2 / 3, 9);
  });
});

describe("fifaBaselineProbs", () => {
  it("da el 100 % al mejor clasificado (numero de ranking mas bajo)", () => {
    expect(fifaBaselineProbs(team(1, 20), team(2, 3)).awayWin).toBe(1);
    expect(fifaBaselineProbs(team(1, 3), team(2, 20)).homeWin).toBe(1);
  });
});

describe("summarize", () => {
  const teams = new Map([
    [1, team(1, 30)],
    [2, team(2, 5)],
  ]);
  const preds = new Map([
    [1, prediction],
    [2, prediction],
  ]);
  // Partido 1: gana el local (acierta el modelo, falla FIFA).
  // Partido 2: empate (fallan los dos).
  const summary = summarize(evaluateAll([fixture(1, 1, 0), fixture(2, 1, 1)], preds, teams));

  it("cuenta aciertos de modelo y referencia", () => {
    expect(summary.total).toBe(2);
    expect(summary.outcomeHits).toBe(1);
    expect(summary.exactHits).toBe(1);
    expect(summary.fifaHits).toBe(0);
    expect(summary.drawsActual).toBe(1);
  });

  it("promedia el Brier de cada predictor", () => {
    // FIFA: 100 % visitante; falla los dos partidos con certeza.
    expect(summary.brier.fifa).toBe(2);
    expect(summary.brier.uniform).toBeCloseTo(2 / 3, 9);
    const drawBrier = 0.6 ** 2 + 0.75 ** 2 + 0.15 ** 2;
    expect(summary.brier.model).toBeCloseTo((0.245 + drawBrier) / 2, 9);
  });

  it("agrupa las tres probabilidades de cada partido en la calibracion", () => {
    const bins = calibrationBins(summary.matches);
    expect(bins.reduce((n, b) => n + b.count, 0)).toBe(6);
    // 0,6 cae en el tramo 60-80 %: ocurrio en 1 de los 2 partidos.
    const bin = bins[3];
    expect(bin.count).toBe(2);
    expect(bin.observed).toBe(0.5);
    expect(bin.meanPredicted).toBeCloseTo(0.6, 9);
  });
});
