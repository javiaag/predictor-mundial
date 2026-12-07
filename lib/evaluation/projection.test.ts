import { describe, expect, it } from "vitest";
import type { Fixture, FixtureResultDetail, TournamentSnapshot } from "@/lib/data/types";
import {
  actualStageByTeam,
  biggestDisappointments,
  biggestSurprises,
  buildProjections,
  expectedStageOf,
  realTopScorers,
} from "./projection";

function result(overrides: Partial<FixtureResultDetail> = {}): FixtureResultDetail {
  return {
    decidedBy: "regular",
    regularTime: { home: 1, away: 0 },
    penalties: null,
    winnerTeamId: null,
    goals: [],
    ...overrides,
  };
}

function knockout(
  stage: string,
  homeTeamId: number,
  awayTeamId: number,
  extra: Partial<Fixture> = {}
): Fixture {
  return {
    id: Math.floor(Math.random() * 1e6),
    apiFootballId: null,
    stage: stage as Fixture["stage"],
    groupName: null,
    matchday: null,
    homeTeamId,
    awayTeamId,
    venue: null,
    kickoffAt: null,
    status: "finished",
    homeGoals: 1,
    awayGoals: 0,
    updatedAt: null,
    result: result({ winnerTeamId: homeTeamId }),
    ...extra,
  };
}

function snapshot(teamId: number, probs: number[]): TournamentSnapshot {
  const [r32, r16, qf, sf, f, c] = probs;
  return {
    teamId,
    createdAt: "2026-06-10T00:00:00Z",
    groupAdvanceProb: r32,
    round32Prob: r32,
    round16Prob: r16,
    quarterfinalProb: qf,
    semifinalProb: sf,
    finalProb: f,
    championProb: c,
  };
}

describe("actualStageByTeam", () => {
  it("toma la ronda mas lejana y corona al ganador de la final", () => {
    const fixtures = [
      knockout("round_of_32", 1, 2),
      knockout("round_of_16", 1, 3),
      knockout("third_place", 3, 4),
      knockout("final", 1, 5),
    ];
    const stages = actualStageByTeam(fixtures, [1, 2, 3, 4, 5, 6]);
    expect(stages.get(1)).toBe("champion");
    expect(stages.get(5)).toBe("final");
    expect(stages.get(3)).toBe("semifinal");
    expect(stages.get(2)).toBe("round_of_32");
    expect(stages.get(6)).toBe("group");
  });
});

describe("expectedStageOf", () => {
  it("es la ronda mas lejana con al menos un 50 %", () => {
    expect(expectedStageOf(snapshot(1, [0.9, 0.6, 0.5, 0.3, 0.1, 0.05]))).toBe("quarterfinal");
    expect(expectedStageOf(snapshot(1, [0.4, 0.2, 0.1, 0.05, 0.01, 0]))).toBe("group");
  });
});

describe("sorpresas y decepciones", () => {
  const snapshots = [
    snapshot(1, [0.95, 0.7, 0.45, 0.3, 0.2, 0.1]), // esperada: octavos
    snapshot(2, [0.6, 0.3, 0.1, 0.05, 0.02, 0.01]), // esperada: dieciseisavos
    snapshot(3, [0.9, 0.5, 0.2, 0.1, 0.05, 0.02]), // esperada: octavos
  ];
  const actual = new Map([
    [1, "group" as const],
    [2, "semifinal" as const],
    [3, "round_of_16" as const],
  ]);
  const projections = buildProjections(snapshots, actual);

  it("calcula la diferencia de rondas y las probabilidades clave", () => {
    const p2 = projections.find((p) => p.teamId === 2)!;
    expect(p2.stageDelta).toBe(3);
    expect(p2.probOfActualStage).toBe(0.05);
    expect(p2.probOfGoingFurther).toBe(0.02);
  });

  it("ordena sorpresas y decepciones y excluye a quien cumplio", () => {
    expect(biggestSurprises(projections).map((p) => p.teamId)).toEqual([2]);
    expect(biggestDisappointments(projections).map((p) => p.teamId)).toEqual([1]);
  });
});

describe("realTopScorers", () => {
  it("ignora autogoles y mantiene los empates en el corte", () => {
    const goal = (teamId: number, name: string, extra = {}) => ({
      teamId,
      name,
      minute: "10",
      penalty: false,
      ownGoal: false,
      ...extra,
    });
    const fixtures = [
      knockout("round_of_32", 1, 2, {
        result: result({
          goals: [
            goal(1, "A"),
            goal(1, "A", { penalty: true }),
            goal(1, "B"),
            goal(2, "C"),
            goal(1, "D", { ownGoal: true }),
            goal(1, "D", { ownGoal: true }),
            goal(1, "D", { ownGoal: true }),
          ],
        }),
      }),
    ];
    const top = realTopScorers(fixtures, 2);
    expect(top.map((s) => [s.name, s.goals])).toEqual([
      ["A", 2],
      ["B", 1],
      ["C", 1],
    ]);
    expect(top[0].penalties).toBe(1);
  });
});
