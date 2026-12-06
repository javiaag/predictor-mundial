import { runDailyRecalculation } from "@/lib/cron/recalculate";

async function main() {
  console.log("Iniciando recalculo diario...");
  const summary = await runDailyRecalculation();

  if (summary.apiFootball) {
    const { teamIds, fixtures, standings, teamForm, topScorers, matchStats } =
      summary.apiFootball;
    console.log("\nIngesta API-Football:");
    console.log(`  Equipos mapeados a id real: ${teamIds.teamsLinked}/48`);
    console.log(
      `  Fixtures: ${fixtures.totalFromApi} recibidos, ${fixtures.matched} cruzados con el seed ` +
        `(${fixtures.finished} terminados, ${fixtures.live} en vivo)`
    );
    console.log(
      `  Standings: ${standings.groups} grupos, ${standings.teamsWithPlayedMatches} equipos con partidos jugados`
    );
    console.log(
      `  Forma reciente: ${teamForm.teamsUpdated} equipos actualizados, ` +
        `${teamForm.teamsWithoutRecentMatches} sin partidos recientes`
    );
    console.log(`  Goleadores: ${topScorers.playersUpdated} jugadores`);
    console.log(`  Estadisticas de partido: ${matchStats.fixturesProcessed} fixtures procesados`);
  }

  console.log(
    `\nListo: ${summary.predictionsUpdated} predicciones actualizadas, ` +
      `${summary.tournamentTeams} equipos en el Monte Carlo de torneo, ` +
      `${summary.goldenBootCandidates} candidatos a Bota de Oro. ` +
      `API-Football: ${summary.apiFootballUsed ? "usada" : "omitida"}.`
  );
}

main().catch((err) => {
  console.error("Error en el recalculo diario:", err);
  process.exit(1);
});
