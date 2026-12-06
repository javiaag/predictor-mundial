import { computeLambdas, type TeamStrengthInput } from "./lambda";

export interface TournamentTeam extends TeamStrengthInput {
  id: number;
  groupName: string;
}

export interface TournamentCounts {
  /** Termina 1ro o 2do de su grupo (clasificacion directa). */
  top2: number;
  /** Llega a la ronda de 32 (top2 + mejores tercerros). */
  round32: number;
  round16: number;
  quarterfinal: number;
  semifinal: number;
  final: number;
  champion: number;
}

export interface TournamentSimulationResult {
  iterations: number;
  counts: Map<number, TournamentCounts>;
}

export interface TournamentProbabilities {
  teamId: number;
  groupAdvanceProb: number;
  round32Prob: number;
  round16Prob: number;
  quarterfinalProb: number;
  semifinalProb: number;
  finalProb: number;
  championProb: number;
}

/**
 * Orden de seeding estandar para un cuadro de eliminacion directa de 32
 * (seed 1 y 2 solo pueden cruzarse en la final). Las 32 posiciones del
 * bracket se llenan con los 32 clasificados ordenados por fuerza
 * (1 = mas fuerte). Es una aproximacion propia del cuadro: el cruce
 * oficial de la FIFA depende de que terceros puntuales clasifiquen.
 */
const BRACKET_SEED_ORDER = [
  1, 32, 16, 17, 8, 25, 9, 24, 4, 29, 13, 20, 5, 28, 12, 21, 2, 31, 15, 18, 7,
  26, 10, 23, 3, 30, 14, 19, 6, 27, 11, 22,
];

const STAGE_BY_ROUND_SIZE: Record<number, keyof TournamentCounts> = {
  16: "round16",
  8: "quarterfinal",
  4: "semifinal",
  2: "final",
  1: "champion",
};

/** Generador pseudoaleatorio determinista (mulberry32), util para tests. */
export function createSeededRng(seed: number): () => number {
  let a = seed;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Muestra un entero de una distribucion Poisson(lambda) (algoritmo de Knuth). */
export function poissonSample(lambda: number, rng: () => number): number {
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= rng();
  } while (p > limit);
  return k - 1;
}

export function simulateMatchScore(
  lambdaHome: number,
  lambdaAway: number,
  rng: () => number
): { homeGoals: number; awayGoals: number } {
  return {
    homeGoals: poissonSample(lambdaHome, rng),
    awayGoals: poissonSample(lambdaAway, rng),
  };
}

interface GroupStandingRow {
  teamId: number;
  points: number;
  gf: number;
  ga: number;
  gd: number;
}

/**
 * Tabla de posiciones simplificada: puntos -> diferencia de gol -> goles a
 * favor -> desempate aleatorio. (No replica el head-to-head exacto de FIFA).
 */
function computeGroupStandings(
  teamIds: number[],
  results: {
    homeTeamId: number;
    awayTeamId: number;
    homeGoals: number;
    awayGoals: number;
  }[],
  rng: () => number
): GroupStandingRow[] {
  const table = new Map<number, { points: number; gf: number; ga: number }>();
  for (const id of teamIds) table.set(id, { points: 0, gf: 0, ga: 0 });

  for (const r of results) {
    const home = table.get(r.homeTeamId)!;
    const away = table.get(r.awayTeamId)!;
    home.gf += r.homeGoals;
    home.ga += r.awayGoals;
    away.gf += r.awayGoals;
    away.ga += r.homeGoals;

    if (r.homeGoals > r.awayGoals) home.points += 3;
    else if (r.homeGoals < r.awayGoals) away.points += 3;
    else {
      home.points += 1;
      away.points += 1;
    }
  }

  return teamIds
    .map((id) => {
      const row = table.get(id)!;
      return {
        teamId: id,
        points: row.points,
        gf: row.gf,
        ga: row.ga,
        gd: row.gf - row.ga,
        tiebreak: rng(),
      };
    })
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.gd - a.gd ||
        b.gf - a.gf ||
        b.tiebreak - a.tiebreak
    );
}

function simulateKnockoutMatch(
  home: TournamentTeam,
  away: TournamentTeam,
  rng: () => number
): TournamentTeam {
  const { lambdaHome, lambdaAway } = computeLambdas(home, away);
  const score = simulateMatchScore(lambdaHome, lambdaAway, rng);

  if (score.homeGoals > score.awayGoals) return home;
  if (score.homeGoals < score.awayGoals) return away;
  // Empate -> tanda de penales: se modela como 50/50.
  return rng() < 0.5 ? home : away;
}

function groupTeamsByGroup(teams: TournamentTeam[]): Map<string, TournamentTeam[]> {
  const groups = new Map<string, TournamentTeam[]>();
  for (const team of teams) {
    const list = groups.get(team.groupName) ?? [];
    list.push(team);
    groups.set(team.groupName, list);
  }
  return groups;
}

function emptyCounts(): TournamentCounts {
  return {
    top2: 0,
    round32: 0,
    round16: 0,
    quarterfinal: 0,
    semifinal: 0,
    final: 0,
    champion: 0,
  };
}

/**
 * Corre el torneo `iterations` veces (Monte Carlo) y cuenta cuantas veces
 * cada equipo alcanza cada etapa. Requiere exactamente 12 grupos de 4
 * equipos (48 en total), como el formato del Mundial 2026.
 */
export function runTournamentSimulations(
  teams: TournamentTeam[],
  iterations = 10000,
  rng: () => number = Math.random
): TournamentSimulationResult {
  const counts = new Map<number, TournamentCounts>();
  for (const team of teams) counts.set(team.id, emptyCounts());

  const teamsByGroup = groupTeamsByGroup(teams);
  const teamMap = new Map(teams.map((t) => [t.id, t]));

  for (let iter = 0; iter < iterations; iter++) {
    const top2: number[] = [];
    const thirdPlaced: { teamId: number; points: number; gd: number; gf: number; tiebreak: number }[] = [];

    for (const groupTeams of teamsByGroup.values()) {
      const results: {
        homeTeamId: number;
        awayTeamId: number;
        homeGoals: number;
        awayGoals: number;
      }[] = [];

      for (let i = 0; i < groupTeams.length; i++) {
        for (let j = i + 1; j < groupTeams.length; j++) {
          const { lambdaHome, lambdaAway } = computeLambdas(
            groupTeams[i],
            groupTeams[j]
          );
          const score = simulateMatchScore(lambdaHome, lambdaAway, rng);
          results.push({
            homeTeamId: groupTeams[i].id,
            awayTeamId: groupTeams[j].id,
            ...score,
          });
        }
      }

      const standings = computeGroupStandings(
        groupTeams.map((t) => t.id),
        results,
        rng
      );

      top2.push(standings[0].teamId, standings[1].teamId);
      thirdPlaced.push({
        teamId: standings[2].teamId,
        points: standings[2].points,
        gd: standings[2].gd,
        gf: standings[2].gf,
        tiebreak: rng(),
      });
    }

    const bestThirds = [...thirdPlaced]
      .sort(
        (a, b) =>
          b.points - a.points ||
          b.gd - a.gd ||
          b.gf - a.gf ||
          b.tiebreak - a.tiebreak
      )
      .slice(0, 8);

    const qualified = [...top2, ...bestThirds.map((t) => t.teamId)];

    for (const id of top2) counts.get(id)!.top2 += 1;
    for (const id of qualified) counts.get(id)!.round32 += 1;

    const seeded = [...qualified].sort(
      (a, b) => teamMap.get(a)!.fifaRank - teamMap.get(b)!.fifaRank
    );

    const bracket: TournamentTeam[] = new Array(32);
    BRACKET_SEED_ORDER.forEach((seedNumber, position) => {
      bracket[position] = teamMap.get(seeded[seedNumber - 1])!;
    });

    let currentRound = bracket;
    while (currentRound.length > 1) {
      const nextRound: TournamentTeam[] = [];
      for (let i = 0; i < currentRound.length; i += 2) {
        nextRound.push(
          simulateKnockoutMatch(currentRound[i], currentRound[i + 1], rng)
        );
      }

      const stageKey = STAGE_BY_ROUND_SIZE[nextRound.length];
      for (const team of nextRound) counts.get(team.id)![stageKey] += 1;

      currentRound = nextRound;
    }
  }

  return { iterations, counts };
}

export function toProbabilities(
  result: TournamentSimulationResult
): TournamentProbabilities[] {
  return Array.from(result.counts.entries()).map(([teamId, c]) => ({
    teamId,
    groupAdvanceProb: c.top2 / result.iterations,
    round32Prob: c.round32 / result.iterations,
    round16Prob: c.round16 / result.iterations,
    quarterfinalProb: c.quarterfinal / result.iterations,
    semifinalProb: c.semifinal / result.iterations,
    finalProb: c.final / result.iterations,
    championProb: c.champion / result.iterations,
  }));
}
