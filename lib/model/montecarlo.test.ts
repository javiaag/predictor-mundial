import { describe, expect, it } from "vitest";
import { TEAMS_2026 } from "@/lib/data/teams-2026";
import {
  createSeededRng,
  runTournamentSimulations,
  toProbabilities,
  type TournamentCounts,
  type TournamentTeam,
} from "./montecarlo";

const TEAMS: TournamentTeam[] = TEAMS_2026.map((team, index) => ({
  id: index + 1,
  groupName: team.groupName,
  fifaRank: team.fifaRank,
  strengthRating: team.fifaPoints,
  isHost: team.isHost,
}));

const ITERATIONS = 200;

function run() {
  return runTournamentSimulations(TEAMS, ITERATIONS, createSeededRng(42));
}

describe("runTournamentSimulations", () => {
  it("cada grupo reparte exactamente 2 cupos de top2 por iteracion", () => {
    const { counts } = run();
    const groups = new Map<string, TournamentTeam[]>();
    for (const team of TEAMS) {
      const list = groups.get(team.groupName) ?? [];
      list.push(team);
      groups.set(team.groupName, list);
    }

    for (const [, groupTeams] of groups) {
      const total = groupTeams.reduce(
        (sum, t) => sum + counts.get(t.id)!.top2,
        0
      );
      expect(total).toBe(ITERATIONS * 2);
    }
  });

  it("el numero de equipos por etapa coincide con el formato del torneo", () => {
    const { counts } = run();
    const sumStage = (stage: keyof TournamentCounts) =>
      Array.from(counts.values()).reduce((s, c) => s + c[stage], 0);

    expect(sumStage("round32")).toBe(ITERATIONS * 32);
    expect(sumStage("round16")).toBe(ITERATIONS * 16);
    expect(sumStage("quarterfinal")).toBe(ITERATIONS * 8);
    expect(sumStage("semifinal")).toBe(ITERATIONS * 4);
    expect(sumStage("final")).toBe(ITERATIONS * 2);
    expect(sumStage("champion")).toBe(ITERATIONS * 1);
  });

  it("las etapas son monotonas decrecientes para cada equipo", () => {
    const { counts } = run();
    for (const c of counts.values()) {
      expect(c.round32).toBeGreaterThanOrEqual(c.top2);
      expect(c.round16).toBeLessThanOrEqual(c.round32);
      expect(c.quarterfinal).toBeLessThanOrEqual(c.round16);
      expect(c.semifinal).toBeLessThanOrEqual(c.quarterfinal);
      expect(c.final).toBeLessThanOrEqual(c.semifinal);
      expect(c.champion).toBeLessThanOrEqual(c.final);
    }
  });
});

describe("toProbabilities", () => {
  it("todas las probabilidades quedan en [0, 1] y championProb suma ~1", () => {
    const result = run();
    const probs = toProbabilities(result);

    let championTotal = 0;
    for (const p of probs) {
      for (const value of [
        p.groupAdvanceProb,
        p.round32Prob,
        p.round16Prob,
        p.quarterfinalProb,
        p.semifinalProb,
        p.finalProb,
        p.championProb,
      ]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
      championTotal += p.championProb;
    }

    expect(championTotal).toBeCloseTo(1, 6);
  });

  it("un equipo mucho mas fuerte que sus rivales de grupo avanza con mas frecuencia", () => {
    const result = run();
    const probs = toProbabilities(result);

    // Grupo A: Mexico (rank 14) vs Sudafrica (54), Corea del Sur (25), Chequia (39).
    const mexico = probs.find((p) => p.teamId === 1)!;
    const sudafrica = probs.find((p) => p.teamId === 2)!;

    expect(mexico.round32Prob).toBeGreaterThanOrEqual(sudafrica.round32Prob);
  });
});
