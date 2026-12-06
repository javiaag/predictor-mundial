import { createClient, type Client } from "@libsql/client";

let instance: Client | null = null;

/**
 * Cliente libSQL para la base de datos Turso (lectura en produccion). Solo
 * se invoca cuando shouldUseTurso() (lib/db/static-repository.ts) devuelve
 * true, asi que TURSO_DATABASE_URL debe estar configurada en ese caso.
 */
export function getTursoClient(): Client {
  if (instance) return instance;

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url) {
    throw new Error("TURSO_DATABASE_URL no esta configurada");
  }

  instance = createClient({ url, authToken });
  return instance;
}
