import { NextResponse } from "next/server";
import { runDailyRecalculation } from "@/lib/cron/recalculate";
import { hydrateFromTursoIfEmpty } from "@/lib/db/hydrate-turso";
import { syncTurso } from "@/lib/db/sync-turso";

export const dynamic = "force-dynamic";

// Tope del plan Hobby de Vercel para funciones serverless. La ingesta
// (forma reciente de 48 equipos, ~350ms de pausa cada una) mas el Monte
// Carlo de 10.000 iteraciones tardan ~25s en local, dejando margen.
export const maxDuration = 60;

/**
 * Cron diario: refresca datos desde API-Football, recalcula predicciones
 * (Poisson + Monte Carlo, mismo pipeline que `pnpm cron:run`) y sube el
 * resultado a Turso (mismo pipeline que `pnpm db:sync-turso`).
 *
 * Protegido con CRON_SECRET: Vercel Cron envia automaticamente el header
 * `Authorization: Bearer <CRON_SECRET>` cuando esa variable de entorno esta
 * configurada en el proyecto.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const startedAt = Date.now();
  const hydration = await hydrateFromTursoIfEmpty();
  const recalculation = await runDailyRecalculation();
  const sync = await syncTurso();

  return NextResponse.json({
    ok: true,
    durationMs: Date.now() - startedAt,
    hydration,
    recalculation,
    sync,
  });
}
