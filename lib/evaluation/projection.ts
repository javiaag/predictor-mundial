import type { Fixture, TournamentSnapshot } from "@/lib/data/types";

/**
 * Proyeccion frente a realidad: hasta que ronda llego de verdad cada
 * seleccion y que probabilidad le daba el Monte Carlo previo al torneo.
 */

/** Rondas en orden. El indice es la "profundidad" alcanzada. */
export const STAGES = [
  "group",
  "round_of_32",
  "round_of_16",
  "quarterfinal",
  "semifinal",
  "final",
  "champion",
] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  group: "Fase de grupos",
  round_of_32: "Dieciseisavos",
  round_of_16: "Octavos",
  quarterfinal: "Cuartos",
  semifinal: "Semifinales",
  final: "Final",
  champion: "Campeón",
};

/** Etiqueta corta para ejes y celdas estrechas. */
export const STAGE_SHORT_LABELS: Record<Stage, string> = {
  group: "Grupos",
  round_of_32: "1/16",
  round_of_16: "1/8",
  quarterfinal: "1/4",
  semifinal: "Semis",
  final: "Final",
  champion: "Campeón",
};

/** Rondas de eliminacion directa (las que tienen probabilidad en el snapshot). */
export const KNOCKOUT_STAGES = STAGES.slice(1) as Exclude<Stage, "group">[];

export function stageIndex(stage: Stage): number {
  return STAGES.indexOf(stage);
}

/** Probabilidad prevista de llegar (al menos) a cada ronda. La fase de grupos es 1. */
export function probOfReaching(snapshot: TournamentSnapshot, stage: Stage): number {
  switch (stage) {
    case "group":
      return 1;
    case "round_of_32":
      return snapshot.round32Prob;
    case "round_of_16":
      return snapshot.round16Prob;
    case "quarterfinal":
      return snapshot.quarterfinalProb;
    case "semifinal":
      return snapshot.semifinalProb;
    case "final":
      return snapshot.finalProb;
    case "champion":
      return snapshot.championProb;
  }
}

const FIXTURE_STAGE_TO_STAGE: Record<string, Stage> = {
  round_of_32: "round_of_32",
  round_of_16: "round_of_16",
  quarterfinal: "quarterfinal",
  semifinal: "semifinal",
  // El partido por el tercer puesto lo juegan los semifinalistas eliminados.
  third_place: "semifinal",
  final: "final",
};

/** Ronda mas lejana alcanzada por cada seleccion segun los partidos jugados. */
export function actualStageByTeam(fixtures: Fixture[], teamIds: number[]): Map<number, Stage> {
  const reached = new Map<number, Stage>(teamIds.map((id) => [id, "group" as Stage]));
  const promote = (teamId: number | null, stage: Stage) => {
    if (teamId === null) return;
    const current = reached.get(teamId) ?? "group";
    if (stageIndex(stage) > stageIndex(current)) reached.set(teamId, stage);
  };

  for (const f of fixtures) {
    const stage = FIXTURE_STAGE_TO_STAGE[f.stage];
    if (!stage) continue;
    promote(f.homeTeamId, stage);
    promote(f.awayTeamId, stage);
    if (f.stage === "final" && f.status === "finished" && f.result?.winnerTeamId) {
      promote(f.result.winnerTeamId, "champion");
    }
  }
  return reached;
}

export interface TeamProjection {
  teamId: number;
  snapshot: TournamentSnapshot;
  actualStage: Stage;
  /** Probabilidad prevista de llegar a la ronda que alcanzo de verdad. */
  probOfActualStage: number;
  /**
   * Probabilidad prevista de pasar de esa ronda (la siguiente). Null para el
   * campeon, que no tiene ronda siguiente.
   */
  probOfGoingFurther: number | null;
  /** Ronda mas lejana con al menos un 50 % de probabilidad prevista. */
  expectedStage: Stage;
  /** Rondas de diferencia entre lo real y lo esperado (positivo: llego mas lejos). */
  stageDelta: number;
}

/** La ronda mas lejana a la que el modelo daba al menos un 50 % de llegar. */
export function expectedStageOf(snapshot: TournamentSnapshot): Stage {
  let expected: Stage = "group";
  for (const stage of KNOCKOUT_STAGES) {
    if (probOfReaching(snapshot, stage) >= 0.5) expected = stage;
  }
  return expected;
}

export function buildProjections(
  snapshots: TournamentSnapshot[],
  actual: Map<number, Stage>
): TeamProjection[] {
  return snapshots.map((snapshot) => {
    const actualStage = actual.get(snapshot.teamId) ?? "group";
    const next = STAGES[stageIndex(actualStage) + 1];
    const expectedStage = expectedStageOf(snapshot);
    return {
      teamId: snapshot.teamId,
      snapshot,
      actualStage,
      probOfActualStage: probOfReaching(snapshot, actualStage),
      probOfGoingFurther: next ? probOfReaching(snapshot, next) : null,
      expectedStage,
      stageDelta: stageIndex(actualStage) - stageIndex(expectedStage),
    };
  });
}

/**
 * Sorpresas: las que llegaron mas rondas por encima de lo esperado.
 * En empate, primero la que tenia menos probabilidad de llegar.
 */
export function biggestSurprises(projections: TeamProjection[], limit = 5): TeamProjection[] {
  return projections
    .filter((p) => p.stageDelta > 0)
    .sort((a, b) => b.stageDelta - a.stageDelta || a.probOfActualStage - b.probOfActualStage)
    .slice(0, limit);
}

/**
 * Decepciones: las que cayeron mas rondas por debajo de lo esperado.
 * En empate, primero la que tenia mas probabilidad de pasar de esa ronda.
 */
export function biggestDisappointments(
  projections: TeamProjection[],
  limit = 5
): TeamProjection[] {
  return projections
    .filter((p) => p.stageDelta < 0)
    .sort(
      (a, b) =>
        a.stageDelta - b.stageDelta || (b.probOfGoingFurther ?? 0) - (a.probOfGoingFurther ?? 0)
    )
    .slice(0, limit);
}

export interface ScorerTally {
  name: string;
  teamId: number;
  goals: number;
  penalties: number;
}

/**
 * Maximos goleadores reales del torneo (los autogoles no cuentan). Orden:
 * goles, luego menos penaltis y luego nombre. Devuelve todos los empatados
 * con el ultimo puesto que entra en `limit`.
 */
export function realTopScorers(fixtures: Fixture[], limit = 5): ScorerTally[] {
  const tally = new Map<string, ScorerTally>();
  for (const f of fixtures) {
    for (const g of f.result?.goals ?? []) {
      if (g.ownGoal) continue;
      const key = `${g.teamId}:${g.name}`;
      const entry = tally.get(key) ?? { name: g.name, teamId: g.teamId, goals: 0, penalties: 0 };
      entry.goals += 1;
      if (g.penalty) entry.penalties += 1;
      tally.set(key, entry);
    }
  }
  const sorted = [...tally.values()].sort(
    (a, b) => b.goals - a.goals || a.penalties - b.penalties || a.name.localeCompare(b.name)
  );
  const cutoff = sorted[limit - 1]?.goals ?? 0;
  return sorted.filter((s, i) => i < limit || s.goals === cutoff);
}
