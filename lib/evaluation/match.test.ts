import { describe, expect, it } from "vitest";
import type { Fixture } from "@/lib/data/types";
import { evaluateMatch, mostLikelyOutcome, outcomeOf, regularTimeScore } from "./match";

function fixture(overrides: Partial<Fixture> = {}): Fixture {
  return {
    id: 1,
    apiFootballId: null,
    stage: "group",
    groupName: "A",
    matchday: 1,
    homeTeamId: 1,
    awayTeamId: 2,
    venue: null,
    kickoffAt: "2026-06-11T19:00:00+00:00",
    status: "finished",
    homeGoals: 2,
    awayGoals: 0,
    updatedAt: null,
    ...overrides,
  };
}

const prediction = {
  outcome: { homeWin: 0.55, draw: 0.25, awayWin: 0.2 },
  topScorelines: [
    { home: 1, away: 0, prob: 0.12 },
    { home: 2, away: 0, prob: 0.1 },
    { home: 1, away: 1, prob: 0.09 },
  ],
};

describe("outcomeOf", () => {
  it("clasifica local, empate y visitante", () => {
    expect(outcomeOf(2, 1)).toBe("home");
    expect(outcomeOf(1, 1)).toBe("draw");
    expect(outcomeOf(0, 3)).toBe("away");
  });
});

describe("mostLikelyOutcome", () => {
  it("elige la probabilidad mas alta", () => {
    expect(mostLikelyOutcome({ homeWin: 0.2, draw: 0.3, awayWin: 0.5 })).toBe("away");
    expect(mostLikelyOutcome({ homeWin: 0.3, draw: 0.4, awayWin: 0.3 })).toBe("draw");
  });
});

describe("regularTimeScore", () => {
  it("usa el marcador de 90 minutos cuando hubo prorroga", () => {
    const f = fixture({
      homeGoals: 1,
      awayGoals: 0,
      result: {
        decidedBy: "extra_time",
        regularTime: { home: 0, away: 0 },
        penalties: null,
        winnerTeamId: 1,
        goals: [],
      },
    });
    expect(regularTimeScore(f)).toEqual({ home: 0, away: 0 });
  });
});

describe("evaluateMatch", () => {
  it("marca acierto de 1X2 y la posicion del marcador real en el top", () => {
    const e = evaluateMatch(fixture(), prediction)!;
    expect(e.outcomeHit).toBe(true);
    expect(e.exactHit).toBe(false);
    expect(e.actualScorelineRank).toBe(2);
    expect(e.probOfActualOutcome).toBe(0.55);
  });

  it("detecta marcador exacto", () => {
    const e = evaluateMatch(fixture({ homeGoals: 1, awayGoals: 0 }), prediction)!;
    expect(e.exactHit).toBe(true);
    expect(e.actualScorelineRank).toBe(1);
  });

  it("detecta fallo de 1X2", () => {
    const e = evaluateMatch(fixture({ homeGoals: 0, awayGoals: 1 }), prediction)!;
    expect(e.outcomeHit).toBe(false);
    expect(e.actualOutcome).toBe("away");
    expect(e.probOfActualOutcome).toBe(0.2);
    expect(e.actualScorelineRank).toBeNull();
  });

  it("devuelve null sin prediccion o sin resultado", () => {
    expect(evaluateMatch(fixture(), null)).toBeNull();
    expect(
      evaluateMatch(fixture({ status: "scheduled", homeGoals: null, awayGoals: null }), prediction)
    ).toBeNull();
  });
});
