import { getTursoClient } from "./turso-client";
import type { Fixture, GoldenBootSnapshot, Team, TournamentSnapshot } from "@/lib/data/types";
import type { StoredPrediction } from "./repository";
import {
  mapFixture,
  mapGoldenBootSnapshot,
  mapPrediction,
  mapTeam,
  mapTournamentSnapshot,
  type FixtureRow,
  type GoldenBootSnapshotRow,
  type PredictionRow,
  type TeamRow,
  type TournamentSnapshotRow,
} from "./mappers";

/**
 * Repositorio de lectura contra Turso (libSQL en la nube), usado en
 * produccion (ver shouldUseTurso() en lib/db/static-repository.ts). Misma
 * forma que las funciones de lectura de lib/db/repository.ts, pero async
 * porque @libsql/client habla por red. Los datos se sincronizan con
 * `pnpm db:sync-turso` (scripts/sync-turso.ts).
 */

export async function getAllTeams(): Promise<Team[]> {
  const client = getTursoClient();
  const result = await client.execute(
    "SELECT * FROM teams ORDER BY group_name, fifa_rank ASC"
  );
  return result.rows.map((row) => mapTeam(row as unknown as TeamRow));
}

export async function getTeamById(id: number): Promise<Team | null> {
  const client = getTursoClient();
  const result = await client.execute({
    sql: "SELECT * FROM teams WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0];
  return row ? mapTeam(row as unknown as TeamRow) : null;
}

export async function getTeamsByGroup(groupName: string): Promise<Team[]> {
  const client = getTursoClient();
  const result = await client.execute({
    sql: "SELECT * FROM teams WHERE group_name = ? ORDER BY fifa_rank ASC",
    args: [groupName],
  });
  return result.rows.map((row) => mapTeam(row as unknown as TeamRow));
}

export async function getGroupNames(): Promise<string[]> {
  const client = getTursoClient();
  const result = await client.execute(
    "SELECT DISTINCT group_name FROM teams ORDER BY group_name"
  );
  return result.rows.map((row) => (row as unknown as { group_name: string }).group_name);
}

export async function getAllFixtures(): Promise<Fixture[]> {
  const client = getTursoClient();
  const result = await client.execute(
    "SELECT * FROM fixtures ORDER BY group_name, matchday, id"
  );
  return result.rows.map((row) => mapFixture(row as unknown as FixtureRow));
}

export async function getFixtureById(id: number): Promise<Fixture | null> {
  const client = getTursoClient();
  const result = await client.execute({
    sql: "SELECT * FROM fixtures WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0];
  return row ? mapFixture(row as unknown as FixtureRow) : null;
}

export async function getFixturesByGroup(groupName: string): Promise<Fixture[]> {
  const client = getTursoClient();
  const result = await client.execute({
    sql: "SELECT * FROM fixtures WHERE group_name = ? ORDER BY matchday, id",
    args: [groupName],
  });
  return result.rows.map((row) => mapFixture(row as unknown as FixtureRow));
}

export async function getLatestPredictionByFixture(
  fixtureId: number
): Promise<StoredPrediction | null> {
  const client = getTursoClient();
  const result = await client.execute({
    sql: "SELECT * FROM predictions WHERE fixture_id = ? ORDER BY created_at DESC, id DESC LIMIT 1",
    args: [fixtureId],
  });
  const row = result.rows[0];
  return row ? mapPrediction(row as unknown as PredictionRow) : null;
}

export async function getLatestPredictions(): Promise<StoredPrediction[]> {
  const client = getTursoClient();
  const result = await client.execute(
    `SELECT p.* FROM predictions p
     INNER JOIN (
       SELECT fixture_id, MAX(id) AS max_id FROM predictions GROUP BY fixture_id
     ) latest ON latest.max_id = p.id`
  );
  return result.rows.map((row) => mapPrediction(row as unknown as PredictionRow));
}

export async function getLatestTournamentSnapshots(): Promise<TournamentSnapshot[]> {
  const client = getTursoClient();
  const latest = await client.execute(
    "SELECT MAX(created_at) AS created_at FROM tournament_snapshots"
  );
  const createdAt = (latest.rows[0] as unknown as { created_at: string | null })?.created_at;
  if (!createdAt) return [];

  const result = await client.execute({
    sql: "SELECT * FROM tournament_snapshots WHERE created_at = ? ORDER BY champion_prob DESC",
    args: [createdAt],
  });
  return result.rows.map((row) =>
    mapTournamentSnapshot(row as unknown as TournamentSnapshotRow)
  );
}

export async function getLatestGoldenBootSnapshots(limit = 10): Promise<GoldenBootSnapshot[]> {
  const client = getTursoClient();
  const latest = await client.execute(
    "SELECT MAX(created_at) AS created_at FROM golden_boot_snapshots"
  );
  const createdAt = (latest.rows[0] as unknown as { created_at: string | null })?.created_at;
  if (!createdAt) return [];

  const result = await client.execute({
    sql: `SELECT g.player_id, g.created_at, g.expected_goals, g.win_prob, p.name, p.team_id
          FROM golden_boot_snapshots g
          JOIN players p ON p.id = g.player_id
          WHERE g.created_at = ?
          ORDER BY g.win_prob DESC
          LIMIT ?`,
    args: [createdAt, limit],
  });
  return result.rows.map((row) =>
    mapGoldenBootSnapshot(row as unknown as GoldenBootSnapshotRow)
  );
}
