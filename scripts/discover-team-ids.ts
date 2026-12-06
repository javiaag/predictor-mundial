import { apiFootballGet } from "@/lib/data/api-football";

interface LeagueResponse {
  response: {
    league: { id: number; name: string; type: string };
    seasons: { year: number; start: string; end: string; current: boolean }[];
  }[];
}

interface TeamsResponse {
  response: {
    team: { id: number; name: string; code: string | null; country: string };
  }[];
}

/**
 * Script de descubrimiento (uso unico): confirma que la Copa del Mundo 2026
 * es league id 1 / season 2026 en API-Football y lista los equipos
 * participantes con su id real, para construir lib/data/team-mapping.ts.
 */
async function main() {
  const leagues = await apiFootballGet<LeagueResponse>("/leagues", { id: "1" });
  const league = leagues.response[0];
  console.log(`Liga: ${league?.league.name} (id ${league?.league.id}, ${league?.league.type})`);
  console.log(
    "Temporadas:",
    league?.seasons.map((s) => `${s.year}${s.current ? " (current)" : ""}`).join(", ")
  );

  const teams = await apiFootballGet<TeamsResponse>("/teams", {
    league: "1",
    season: "2026",
  });
  console.log(`\nEquipos encontrados: ${teams.response.length}`);
  for (const t of teams.response) {
    console.log(`${t.team.id}\t${t.team.code ?? "-"}\t${t.team.name}\t(${t.team.country})`);
  }
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
