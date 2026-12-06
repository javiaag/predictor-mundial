import { getDb } from "@/lib/db/client";
import { getTursoClient } from "@/lib/db/turso-client";
import { SCHEMA } from "@/lib/db/schema";
import type { InStatement } from "@libsql/client";

type Row = Record<string, string | number | null>;

function buildInsert(table: string, row: Row): InStatement {
  const columns = Object.keys(row);
  const placeholders = columns.map(() => "?").join(", ");
  return {
    sql: `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders})`,
    args: columns.map((c) => row[c]),
  };
}

export interface TursoSyncSummary {
  teams: number;
  players: number;
  fixtures: number;
  predictions: number;
  tournamentSnapshots: number;
  goldenBootSnapshots: number;
  statements: number;
}

/**
 * Crea en Turso el mismo esquema que usa la app local (lib/db/schema.ts) y
 * sube una copia de los datos que hoy se sirven a las paginas: equipos,
 * jugadores, partidos, predicciones calibradas (la mas reciente por
 * partido) y la ultima foto de Monte Carlo del torneo y de la Bota de Oro.
 *
 * Reemplaza el contenido de esas tablas en cada ejecucion (DELETE + INSERT
 * dentro de una sola transaccion), asi que es seguro re-ejecutarlo despues
 * de cada recalculo (pnpm cron:run o /api/cron) para mantener Turso al dia.
 */
export async function syncTurso(): Promise<TursoSyncSummary> {
  const db = getDb();
  const turso = getTursoClient();

  await turso.executeMultiple(SCHEMA);

  const teams = db.prepare("SELECT * FROM teams").all() as Row[];
  const players = db.prepare("SELECT * FROM players").all() as Row[];
  const fixtures = db.prepare("SELECT * FROM fixtures").all() as Row[];
  const predictions = db
    .prepare(
      `SELECT p.* FROM predictions p
       INNER JOIN (
         SELECT fixture_id, MAX(id) AS max_id FROM predictions GROUP BY fixture_id
       ) latest ON latest.max_id = p.id`
    )
    .all() as Row[];
  const tournamentSnapshots = db
    .prepare(
      `SELECT * FROM tournament_snapshots
       WHERE created_at = (SELECT MAX(created_at) FROM tournament_snapshots)`
    )
    .all() as Row[];
  const goldenBootSnapshots = db
    .prepare(
      `SELECT * FROM golden_boot_snapshots
       WHERE created_at = (SELECT MAX(created_at) FROM golden_boot_snapshots)`
    )
    .all() as Row[];

  const statements: InStatement[] = [
    // Borrado en orden hijo -> padre para no depender de foreign_keys.
    "DELETE FROM golden_boot_snapshots",
    "DELETE FROM predictions",
    "DELETE FROM tournament_snapshots",
    "DELETE FROM players",
    "DELETE FROM fixtures",
    "DELETE FROM teams",
    ...teams.map((row) => buildInsert("teams", row)),
    ...players.map((row) => buildInsert("players", row)),
    ...fixtures.map((row) => buildInsert("fixtures", row)),
    ...predictions.map((row) => buildInsert("predictions", row)),
    ...tournamentSnapshots.map((row) => buildInsert("tournament_snapshots", row)),
    ...goldenBootSnapshots.map((row) => buildInsert("golden_boot_snapshots", row)),
  ];

  await turso.batch(statements, "write");

  return {
    teams: teams.length,
    players: players.length,
    fixtures: fixtures.length,
    predictions: predictions.length,
    tournamentSnapshots: tournamentSnapshots.length,
    goldenBootSnapshots: goldenBootSnapshots.length,
    statements: statements.length,
  };
}
