import { getDb } from "@/lib/db/client";
import { getTursoClient } from "@/lib/db/turso-client";
import type { ResultSet } from "@libsql/client";

export interface TursoHydrationSummary {
  hydrated: boolean;
  teams: number;
  fixtures: number;
  players: number;
}

function rowsToObjects(result: ResultSet): Record<string, unknown>[] {
  return result.rows.map((row) => {
    const obj: Record<string, unknown> = {};
    for (const column of result.columns) {
      obj[column] = row[column];
    }
    return obj;
  });
}

function insertRows(db: ReturnType<typeof getDb>, table: string, rows: Record<string, unknown>[]): void {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0]);
  const placeholders = columns.map((c) => `@${c}`).join(", ");
  const insert = db.prepare(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders})`);
  for (const row of rows) {
    insert.run(row);
  }
}

/**
 * En Vercel el SQLite local vive en /tmp y arranca vacio en cada invocacion
 * en frio. Si la tabla teams esta vacia, la rellena (junto con fixtures y
 * players) desde Turso, el inverso de syncTurso(), para que la ingesta y el
 * recalculo tengan la base sobre la que trabajar. En local, donde
 * data/mundial.db ya tiene estos datos, esto es un no-op.
 */
export async function hydrateFromTursoIfEmpty(): Promise<TursoHydrationSummary> {
  const db = getDb();
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM teams").get() as { count: number };
  if (count > 0) {
    return { hydrated: false, teams: 0, fixtures: 0, players: 0 };
  }

  const turso = getTursoClient();
  const [teamsResult, fixturesResult, playersResult] = await Promise.all([
    turso.execute("SELECT * FROM teams"),
    turso.execute("SELECT * FROM fixtures"),
    turso.execute("SELECT * FROM players"),
  ]);

  const teams = rowsToObjects(teamsResult);
  const fixtures = rowsToObjects(fixturesResult);
  const players = rowsToObjects(playersResult);

  const insertAll = db.transaction(() => {
    insertRows(db, "teams", teams);
    insertRows(db, "fixtures", fixtures);
    insertRows(db, "players", players);
  });
  insertAll();

  return { hydrated: true, teams: teams.length, fixtures: fixtures.length, players: players.length };
}
