import fs from "node:fs";
import path from "node:path";
import {
  getAllFixtures,
  getAllTeams,
  getLatestGoldenBootSnapshots,
  getLatestPredictions,
  getLatestTournamentSnapshots,
} from "@/lib/db/repository";

/**
 * Vuelca el estado actual de la base de datos (equipos, partidos, ultimas
 * predicciones y ultimas fotos de Monte Carlo) a lib/data/snapshot.json, que
 * la app lee en build time via lib/db/static-repository.ts. Asi la version
 * desplegada en Vercel no necesita acceso de escritura al filesystem.
 */
function main() {
  const snapshot = {
    generatedAt: new Date().toISOString(),
    teams: getAllTeams(),
    fixtures: getAllFixtures(),
    predictions: getLatestPredictions(),
    tournamentSnapshots: getLatestTournamentSnapshots(),
    goldenBootSnapshots: getLatestGoldenBootSnapshots(20),
  };

  const outPath = path.resolve(process.cwd(), "lib/data/snapshot.json");
  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2) + "\n");

  console.log(
    `Snapshot escrito en ${outPath}: ${snapshot.teams.length} equipos, ` +
      `${snapshot.fixtures.length} partidos, ${snapshot.predictions.length} predicciones, ` +
      `${snapshot.tournamentSnapshots.length} filas de torneo, ` +
      `${snapshot.goldenBootSnapshots.length} de bota de oro.`
  );
}

main();
