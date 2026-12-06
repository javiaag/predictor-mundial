import { describe, expect, it } from "vitest";
import { projectScorers } from "./scorers";

describe("projectScorers", () => {
  it("sin jugadores devuelve un arreglo vacio", () => {
    expect(projectScorers(1.5, 1.2, [])).toEqual([]);
  });

  it("las probabilidades quedan dentro de [0, 1]", () => {
    const projections = projectScorers(1.5, 1.2, [
      { playerId: 1, name: "Delantero", goalsPer90: 0.6 },
      { playerId: 2, name: "Mediocampista", goalsPer90: 0.2 },
    ]);

    for (const p of projections) {
      expect(p.probAnytimeScorer).toBeGreaterThanOrEqual(0);
      expect(p.probAnytimeScorer).toBeLessThanOrEqual(1);
      expect(p.probFirstScorer).toBeGreaterThanOrEqual(0);
      expect(p.probFirstScorer).toBeLessThanOrEqual(1);
    }
  });

  it("un jugador con mas goles por 90 tiene mayor prob. de marcar", () => {
    const [striker, midfielder] = projectScorers(1.5, 1.2, [
      { playerId: 1, name: "Delantero", goalsPer90: 0.6 },
      { playerId: 2, name: "Mediocampista", goalsPer90: 0.2 },
    ]);

    expect(striker.probAnytimeScorer).toBeGreaterThan(midfielder.probAnytimeScorer);
    expect(striker.probFirstScorer).toBeGreaterThan(midfielder.probFirstScorer);
  });

  it("la suma de probFirstScorer del equipo equivale a su prob. de anotar primero", () => {
    const teamLambda = 1.5;
    const opponentLambda = 1.2;
    const players = [
      { playerId: 1, name: "A", goalsPer90: 0.6 },
      { playerId: 2, name: "B", goalsPer90: 0.3 },
      { playerId: 3, name: "C", goalsPer90: 0.1 },
    ];

    const projections = projectScorers(teamLambda, opponentLambda, players);
    const sumFirstScorer = projections.reduce((s, p) => s + p.probFirstScorer, 0);
    const teamScoresFirstProb = teamLambda / (teamLambda + opponentLambda);

    expect(sumFirstScorer).toBeCloseTo(teamScoresFirstProb, 10);
  });
});
