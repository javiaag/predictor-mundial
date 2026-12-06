import snapshot from "@/lib/data/snapshot.json";
import type { Fixture, GoldenBootSnapshot, Team, TournamentSnapshot } from "@/lib/data/types";
import type { StoredPrediction } from "./repository";
import * as turso from "./turso-repository";

/**
 * Repositorio de lectura para las paginas (Server Components).
 *
 * - En produccion (Vercel) con Turso configurado, lee de la base de datos en
 *   la nube via lib/db/turso-repository.ts (datos sincronizados con
 *   `pnpm db:sync-turso`).
 * - En local, lee lib/data/snapshot.json (generado con `pnpm db:export`),
 *   igual que hasta ahora: el filesystem de Vercel es de solo lectura, asi
 *   que ese snapshot sigue siendo el fallback cuando no hay Turso.
 *
 * DATA_SOURCE permite forzar una fuente concreta, por ejemplo para probar
 * Turso en local: DATA_SOURCE=turso pnpm dev.
 */
function shouldUseTurso(): boolean {
  if (process.env.DATA_SOURCE === "turso") return true;
  if (process.env.DATA_SOURCE === "snapshot") return false;
  return Boolean(process.env.VERCEL) && Boolean(process.env.TURSO_DATABASE_URL);
}

const TEAMS = snapshot.teams as unknown as Team[];
const FIXTURES = snapshot.fixtures as unknown as Fixture[];
const PREDICTIONS = snapshot.predictions as unknown as StoredPrediction[];
const TOURNAMENT_SNAPSHOTS = snapshot.tournamentSnapshots as unknown as TournamentSnapshot[];
const GOLDEN_BOOT_SNAPSHOTS = snapshot.goldenBootSnapshots as unknown as GoldenBootSnapshot[];

export async function getAllTeams(): Promise<Team[]> {
  if (shouldUseTurso()) return turso.getAllTeams();
  return TEAMS;
}

export async function getTeamById(id: number): Promise<Team | null> {
  if (shouldUseTurso()) return turso.getTeamById(id);
  return TEAMS.find((t) => t.id === id) ?? null;
}

export async function getTeamsByGroup(groupName: string): Promise<Team[]> {
  if (shouldUseTurso()) return turso.getTeamsByGroup(groupName);
  return TEAMS.filter((t) => t.groupName === groupName);
}

export async function getGroupNames(): Promise<string[]> {
  if (shouldUseTurso()) return turso.getGroupNames();
  return Array.from(new Set(TEAMS.map((t) => t.groupName))).sort();
}

export async function getAllFixtures(): Promise<Fixture[]> {
  if (shouldUseTurso()) return turso.getAllFixtures();
  return FIXTURES;
}

export async function getFixtureById(id: number): Promise<Fixture | null> {
  if (shouldUseTurso()) return turso.getFixtureById(id);
  return FIXTURES.find((f) => f.id === id) ?? null;
}

export async function getFixturesByGroup(groupName: string): Promise<Fixture[]> {
  if (shouldUseTurso()) return turso.getFixturesByGroup(groupName);
  return FIXTURES.filter((f) => f.groupName === groupName);
}

export async function getLatestPredictionByFixture(
  fixtureId: number
): Promise<StoredPrediction | null> {
  if (shouldUseTurso()) return turso.getLatestPredictionByFixture(fixtureId);
  return PREDICTIONS.find((p) => p.fixtureId === fixtureId) ?? null;
}

export async function getLatestPredictions(): Promise<StoredPrediction[]> {
  if (shouldUseTurso()) return turso.getLatestPredictions();
  return PREDICTIONS;
}

export async function getLatestTournamentSnapshots(): Promise<TournamentSnapshot[]> {
  if (shouldUseTurso()) return turso.getLatestTournamentSnapshots();
  return TOURNAMENT_SNAPSHOTS;
}

export async function getLatestGoldenBootSnapshots(limit = 10): Promise<GoldenBootSnapshot[]> {
  if (shouldUseTurso()) return turso.getLatestGoldenBootSnapshots(limit);
  return GOLDEN_BOOT_SNAPSHOTS.slice(0, limit);
}
