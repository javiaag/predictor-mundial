import { syncTurso } from "@/lib/db/sync-turso";

async function main() {
  console.log("Sincronizando con Turso...");
  const summary = await syncTurso();

  console.log(`Aplicando esquema y subiendo ${summary.statements} sentencias...`);
  console.log(
    `Listo: ${summary.teams} equipos, ${summary.players} jugadores, ${summary.fixtures} partidos, ` +
      `${summary.predictions} predicciones, ${summary.tournamentSnapshots} filas de torneo, ` +
      `${summary.goldenBootSnapshots} de bota de oro.`
  );
}

main().catch((err) => {
  console.error("Error sincronizando con Turso:", err);
  process.exit(1);
});
