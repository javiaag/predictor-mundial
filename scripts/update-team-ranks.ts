import { TEAMS_2026 } from "@/lib/data/teams-2026";
import { seedTeam } from "@/lib/db/repository";

/**
 * Re-aplica fifa_rank (y el resto de campos de TEAMS_2026) sobre equipos ya
 * sembrados, identificandolos por `code`. A diferencia de scripts/seed.ts,
 * no toca la tabla fixtures: util para refrescar el ranking FIFA sin
 * arriesgar duplicar partidos.
 */
function main() {
  for (const team of TEAMS_2026) {
    seedTeam(team);
  }
  console.log(`Listo: fifa_rank actualizado para ${TEAMS_2026.length} equipos.`);
}

main();
