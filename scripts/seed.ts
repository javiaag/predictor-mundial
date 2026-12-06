import { TEAMS_2026 } from "@/lib/data/teams-2026";
import { getGroupNames, getTeamsByGroup, seedGroupFixture, seedTeam } from "@/lib/db/repository";

/**
 * Empareja 4 equipos a 3 jornadas, todos contra todos (round robin).
 * Orden de entrada: equipos del grupo ordenados por fifa_rank ascendente.
 */
const ROUND_ROBIN_PAIRS: [number, number][][] = [
  [
    [0, 3],
    [1, 2],
  ],
  [
    [0, 2],
    [3, 1],
  ],
  [
    [0, 1],
    [2, 3],
  ],
];

function main() {
  console.log("Seed: insertando 48 equipos del Mundial 2026...");
  for (const team of TEAMS_2026) {
    seedTeam(team);
  }

  console.log("Seed: generando fixtures de fase de grupos (round robin)...");
  let fixturesCreated = 0;
  for (const groupName of getGroupNames()) {
    const teams = getTeamsByGroup(groupName);
    if (teams.length !== 4) {
      console.warn(
        `Grupo ${groupName} tiene ${teams.length} equipos (se esperaban 4), se omite.`
      );
      continue;
    }

    ROUND_ROBIN_PAIRS.forEach((pairs, matchdayIndex) => {
      for (const [homeIdx, awayIdx] of pairs) {
        seedGroupFixture({
          groupName,
          matchday: matchdayIndex + 1,
          homeTeamId: teams[homeIdx].id,
          awayTeamId: teams[awayIdx].id,
        });
        fixturesCreated += 1;
      }
    });
  }

  console.log(`Listo: ${TEAMS_2026.length} equipos, ${fixturesCreated} fixtures de grupo verificados.`);
}

main();
