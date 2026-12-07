import teamsData from "@/lib/data/archive/teams.json";
import fixturesData from "@/lib/data/archive/fixtures.json";
import predictionsData from "@/lib/data/archive/predictions.json";
import tournamentSnapshotsData from "@/lib/data/archive/tournament-snapshots.json";
import type { Fixture, GoldenBootSnapshot, Team, TournamentSnapshot } from "@/lib/data/types";
import type { StoredPrediction } from "./repository";

/**
 * Repositorio de lectura para las paginas (Server Components).
 *
 * El Mundial 2026 termino el 19/07/2026 y el proyecto quedo congelado como
 * archivo: la web lee unicamente lib/data/archive/*.json (generado con
 * `pnpm archive:export`), sin base de datos ni API en produccion.
 *
 * - Predicciones: la ultima guardada antes del inicio de cada partido (solo
 *   fase de grupos; las eliminatorias no tienen prediccion guardada).
 * - Torneo: la ultima foto del Monte Carlo previa al primer partido.
 */

const TEAMS = teamsData as unknown as Team[];
const FIXTURES = fixturesData as unknown as Fixture[];
const PREDICTIONS = predictionsData as unknown as StoredPrediction[];
const ALL_TOURNAMENT_SNAPSHOTS = tournamentSnapshotsData as unknown as TournamentSnapshot[];

const LATEST_SNAPSHOT_AT = ALL_TOURNAMENT_SNAPSHOTS.reduce(
  (max, s) => (s.createdAt > max ? s.createdAt : max),
  ""
);
const TOURNAMENT_SNAPSHOTS = ALL_TOURNAMENT_SNAPSHOTS.filter(
  (s) => s.createdAt === LATEST_SNAPSHOT_AT
).sort((a, b) => b.championProb - a.championProb);

export async function getAllTeams(): Promise<Team[]> {
  return TEAMS;
}

export async function getTeamById(id: number): Promise<Team | null> {
  return TEAMS.find((t) => t.id === id) ?? null;
}

export async function getTeamsByGroup(groupName: string): Promise<Team[]> {
  return TEAMS.filter((t) => t.groupName === groupName);
}

export async function getGroupNames(): Promise<string[]> {
  return Array.from(new Set(TEAMS.map((t) => t.groupName))).sort();
}

export async function getAllFixtures(): Promise<Fixture[]> {
  return FIXTURES;
}

export async function getFixtureById(id: number): Promise<Fixture | null> {
  return FIXTURES.find((f) => f.id === id) ?? null;
}

export async function getFixturesByGroup(groupName: string): Promise<Fixture[]> {
  return FIXTURES.filter((f) => f.groupName === groupName).sort(
    (a, b) => (a.kickoffAt ?? "").localeCompare(b.kickoffAt ?? "") || a.id - b.id
  );
}

/** Prediccion previa al partido (null en eliminatorias). */
export async function getLatestPredictionByFixture(
  fixtureId: number
): Promise<StoredPrediction | null> {
  return PREDICTIONS.find((p) => p.fixtureId === fixtureId) ?? null;
}

export async function getLatestPredictions(): Promise<StoredPrediction[]> {
  return PREDICTIONS;
}

/** Ultima foto del Monte Carlo antes del torneo, ordenada por prob. de campeon. */
export async function getLatestTournamentSnapshots(): Promise<TournamentSnapshot[]> {
  return TOURNAMENT_SNAPSHOTS;
}

/** No se guardo ninguna foto de la Bota de Oro antes del torneo. */
export async function getLatestGoldenBootSnapshots(limit = 10): Promise<GoldenBootSnapshot[]> {
  void limit;
  return [];
}
