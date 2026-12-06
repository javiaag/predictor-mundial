import { describe, expect, it } from "vitest";
import { createSeededRng } from "./montecarlo";
import {
  estimatePlayerExpectedGoals,
  expectedTournamentMatches,
  simulateGoldenBoot,
} from "./goldenboot";

describe("expectedTournamentMatches", () => {
  it("un equipo que siempre llega a la final juega 8 partidos", () => {
    const matches = expectedTournamentMatches({
      teamId: 1,
      groupAdvanceProb: 1,
      round32Prob: 1,
      round16Prob: 1,
      quarterfinalProb: 1,
      semifinalProb: 1,
      finalProb: 1,
      championProb: 0.5,
    });

    expect(matches).toBeCloseTo(8, 10);
  });

  it("un equipo eliminado siempre en grupos juega 3 partidos", () => {
    const matches = expectedTournamentMatches({
      teamId: 1,
      groupAdvanceProb: 0,
      round32Prob: 0,
      round16Prob: 0,
      quarterfinalProb: 0,
      semifinalProb: 0,
      finalProb: 0,
      championProb: 0,
    });

    expect(matches).toBeCloseTo(3, 10);
  });
});

describe("estimatePlayerExpectedGoals", () => {
  it("escala con la participacion del jugador y los partidos esperados", () => {
    const goals = estimatePlayerExpectedGoals({
      playerGoalsPer90: 0.6,
      teamTotalGoalsPer90: 1.2,
      teamAvgLambda: 1.5,
      expectedMatches: 4,
    });

    // share = 0.5 -> 0.5 * 1.5 * 4 = 3
    expect(goals).toBeCloseTo(3, 10);
  });

  it("devuelve 0 si el equipo no tiene goles registrados", () => {
    const goals = estimatePlayerExpectedGoals({
      playerGoalsPer90: 0.6,
      teamTotalGoalsPer90: 0,
      teamAvgLambda: 1.5,
      expectedMatches: 4,
    });

    expect(goals).toBe(0);
  });
});

describe("simulateGoldenBoot", () => {
  it("la suma de winProb es ~1 y el favorito tiene la mayor probabilidad", () => {
    const candidates = [
      { playerId: 1, name: "Favorito", teamId: 1, expectedGoals: 4 },
      { playerId: 2, name: "Medio", teamId: 2, expectedGoals: 2 },
      { playerId: 3, name: "Outsider", teamId: 3, expectedGoals: 0.5 },
    ];

    const results = simulateGoldenBoot(candidates, 2000, createSeededRng(7));
    const total = results.reduce((s, r) => s + r.winProb, 0);

    expect(total).toBeCloseTo(1, 6);
    const favorito = results.find((r) => r.playerId === 1)!;
    const outsider = results.find((r) => r.playerId === 3)!;
    expect(favorito.winProb).toBeGreaterThan(outsider.winProb);
  });

  it("sin candidatos devuelve un arreglo vacio", () => {
    expect(simulateGoldenBoot([], 100)).toEqual([]);
  });
});
