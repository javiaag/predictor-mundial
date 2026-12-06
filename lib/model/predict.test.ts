import { describe, expect, it } from "vitest";
import { predictMatch } from "./predict";

describe("predictMatch", () => {
  it("calcula los mercados principales para un cruce de fase de grupos", () => {
    const prediction = predictMatch({
      home: { fifaRank: 15, strengthRating: 1685.24, isHost: true },
      away: { fifaRank: 60, strengthRating: 1388.73 },
      stage: "group",
      homePlayers: [{ playerId: 1, name: "Delantero", goalsPer90: 0.5 }],
      awayPlayers: [],
    });

    const { homeWin, draw, awayWin } = prediction.outcome;
    expect(homeWin + draw + awayWin).toBeCloseTo(1, 5);
    expect(homeWin).toBeGreaterThan(awayWin);

    expect(prediction.btts.yes + prediction.btts.no).toBeCloseTo(1, 10);
    expect(prediction.topScorelines).toHaveLength(5);

    expect(prediction.scorers.home).toHaveLength(1);
    expect(prediction.scorers.away).toHaveLength(0);
  });

  it("las lineas de over/under de goles son monotonas decrecientes", () => {
    const { overUnder } = predictMatch({
      home: { fifaRank: 5, strengthRating: 1766.17 },
      away: { fifaRank: 8, strengthRating: 1753.57 },
      stage: "knockout",
    });

    expect(overUnder.line15.over).toBeGreaterThan(overUnder.line25.over);
    expect(overUnder.line25.over).toBeGreaterThan(overUnder.line35.over);
  });

  it("una fase eliminatoria proyecta mas tarjetas que una de grupos en igualdad de condiciones", () => {
    const groupStage = predictMatch({
      home: { fifaRank: 10, strengthRating: 1735.77 },
      away: { fifaRank: 10, strengthRating: 1735.77 },
      stage: "group",
    });
    const knockoutStage = predictMatch({
      home: { fifaRank: 10, strengthRating: 1735.77 },
      away: { fifaRank: 10, strengthRating: 1735.77 },
      stage: "knockout",
    });

    expect(knockoutStage.cards.expectedTotalCards).toBeGreaterThan(
      groupStage.cards.expectedTotalCards
    );
  });

  it("las proyecciones de corners quedan acotadas en [0, 1]", () => {
    const { corners } = predictMatch({
      home: { fifaRank: 3, strengthRating: 1870.69 },
      away: { fifaRank: 4, strengthRating: 1827.05 },
      stage: "knockout",
    });

    expect(corners.over).toBeGreaterThanOrEqual(0);
    expect(corners.over).toBeLessThanOrEqual(1);
    expect(corners.expectedTotalCorners).toBeGreaterThan(0);
  });
});
