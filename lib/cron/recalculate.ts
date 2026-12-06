import {
  getAllFixtures,
  getAllTeams,
  getPlayersByTeam,
  getPlayersWithGoals,
  saveGoldenBootSnapshots,
  savePrediction,
  saveTournamentSnapshots,
} from "@/lib/db/repository";
import { TEAMS_2026 } from "@/lib/data/teams-2026";
import { ingestApiFootballData, type ApiFootballIngestSummary } from "@/lib/data/ingest";
import type { Fixture, FixtureStage, Player, Team } from "@/lib/data/types";
import { computeLambdas, type TeamStrengthInput } from "@/lib/model/lambda";
import { computeStrengthRatings } from "@/lib/model/strength";
import type { MatchStage } from "@/lib/model/cards";
import { predictMatch } from "@/lib/model/predict";
import {
  runTournamentSimulations,
  toProbabilities,
  type TournamentProbabilities,
  type TournamentTeam,
} from "@/lib/model/montecarlo";
import {
  estimatePlayerExpectedGoals,
  expectedTournamentMatches,
  simulateGoldenBoot,
  type GoldenBootCandidate,
} from "@/lib/model/goldenboot";

const TOURNAMENT_ITERATIONS = 10000;

/** Ranking FIFA de un rival "promedio" para estimar el lambda tipico de un equipo. */
const AVERAGE_OPPONENT_RANK = 50;

/**
 * Fuerza combinada (80% ranking FIFA + 20% valor de mercado, ver
 * lib/model/strength.ts) por codigo de equipo, en la misma escala que los
 * puntos FIFA.
 */
const STRENGTH_RATINGS = computeStrengthRatings(TEAMS_2026);
const STRENGTH_RATING_BY_CODE = new Map(
  TEAMS_2026.map((t, i) => [t.code, STRENGTH_RATINGS[i]])
);

/** Fuerza combinada de un rival "promedio": media de los 48 equipos del Mundial 2026. */
const AVERAGE_OPPONENT_STRENGTH =
  Array.from(STRENGTH_RATING_BY_CODE.values()).reduce((sum, r) => sum + r, 0) /
  STRENGTH_RATING_BY_CODE.size;

function strengthRatingFor(team: Team): number {
  return STRENGTH_RATING_BY_CODE.get(team.code) ?? AVERAGE_OPPONENT_STRENGTH;
}

export interface RecalculationSummary {
  generatedAt: string;
  apiFootballUsed: boolean;
  apiFootball?: ApiFootballIngestSummary;
  predictionsUpdated: number;
  tournamentTeams: number;
  goldenBootCandidates: number;
}

const KNOCKOUT_STAGES: FixtureStage[] = [
  "round_of_32",
  "round_of_16",
  "quarterfinal",
  "semifinal",
  "third_place",
  "final",
];

function toMatchStage(stage: FixtureStage): MatchStage {
  return KNOCKOUT_STAGES.includes(stage) ? "knockout" : "group";
}

function toStrengthInput(team: Team): TeamStrengthInput {
  return {
    fifaRank: team.fifaRank ?? AVERAGE_OPPONENT_RANK,
    strengthRating: strengthRatingFor(team),
    attackRating: team.attackRating,
    defenseRating: team.defenseRating,
    formRating: team.formRating,
    isHost: team.isHost,
  };
}

function recalculatePredictions(teams: Team[], fixtures: Fixture[]): number {
  const teamById = new Map(teams.map((t) => [t.id, t]));
  let updated = 0;

  for (const fixture of fixtures) {
    const home = teamById.get(fixture.homeTeamId);
    const away = teamById.get(fixture.awayTeamId);
    if (!home || !away) continue;

    const homePlayers = getPlayersByTeam(home.id)
      .filter((p) => p.goalsPer90 != null && p.goalsPer90 > 0)
      .map((p) => ({ playerId: p.id, name: p.name, goalsPer90: p.goalsPer90! }));
    const awayPlayers = getPlayersByTeam(away.id)
      .filter((p) => p.goalsPer90 != null && p.goalsPer90 > 0)
      .map((p) => ({ playerId: p.id, name: p.name, goalsPer90: p.goalsPer90! }));

    const prediction = predictMatch({
      home: toStrengthInput(home),
      away: toStrengthInput(away),
      stage: toMatchStage(fixture.stage),
      homePlayers,
      awayPlayers,
    });

    savePrediction(fixture.id, prediction);
    updated += 1;
  }

  return updated;
}

function recalculateTournament(teams: Team[]): TournamentProbabilities[] {
  const tournamentTeams: TournamentTeam[] = teams.map((t) => ({
    id: t.id,
    groupName: t.groupName,
    fifaRank: t.fifaRank ?? AVERAGE_OPPONENT_RANK,
    strengthRating: strengthRatingFor(t),
    attackRating: t.attackRating,
    defenseRating: t.defenseRating,
    formRating: t.formRating,
    isHost: t.isHost,
  }));

  const simulation = runTournamentSimulations(tournamentTeams, TOURNAMENT_ITERATIONS);
  const probabilities = toProbabilities(simulation);
  saveTournamentSnapshots(probabilities);
  return probabilities;
}

function recalculateGoldenBoot(
  teams: Team[],
  probabilities: TournamentProbabilities[]
): number {
  const players = getPlayersWithGoals();
  if (players.length === 0) return 0;

  const teamById = new Map(teams.map((t) => [t.id, t]));
  const probsByTeam = new Map(probabilities.map((p) => [p.teamId, p]));

  const playersByTeam = new Map<number, Player[]>();
  for (const player of players) {
    const list = playersByTeam.get(player.teamId) ?? [];
    list.push(player);
    playersByTeam.set(player.teamId, list);
  }

  const candidates: GoldenBootCandidate[] = [];
  for (const [teamId, teamPlayers] of playersByTeam) {
    const team = teamById.get(teamId);
    const teamProbs = probsByTeam.get(teamId);
    if (!team || !teamProbs) continue;

    const expectedMatches = expectedTournamentMatches(teamProbs);
    const totalGoalsPer90 = teamPlayers.reduce((sum, p) => sum + (p.goalsPer90 ?? 0), 0);
    const teamAvgLambda = computeLambdas(
      {
        fifaRank: team.fifaRank ?? AVERAGE_OPPONENT_RANK,
        strengthRating: strengthRatingFor(team),
        isHost: team.isHost,
      },
      { fifaRank: AVERAGE_OPPONENT_RANK, strengthRating: AVERAGE_OPPONENT_STRENGTH }
    ).lambdaHome;

    for (const player of teamPlayers) {
      candidates.push({
        playerId: player.id,
        name: player.name,
        teamId,
        expectedGoals: estimatePlayerExpectedGoals({
          playerGoalsPer90: player.goalsPer90 ?? 0,
          teamTotalGoalsPer90: totalGoalsPer90,
          teamAvgLambda,
          expectedMatches,
        }),
      });
    }
  }

  if (candidates.length === 0) return 0;

  const results = simulateGoldenBoot(candidates, TOURNAMENT_ITERATIONS);
  saveGoldenBootSnapshots(results);
  return results.length;
}

/**
 * Punto de entrada del cron diario: refresca data desde API-Football (si hay
 * key), recalcula las predicciones de cada partido, corre el Monte Carlo de
 * torneo y, si hay datos de jugadores, el de Bota de Oro.
 */
export async function runDailyRecalculation(): Promise<RecalculationSummary> {
  let apiFootball: ApiFootballIngestSummary | undefined;

  if (process.env.APISPORTS_KEY) {
    apiFootball = await ingestApiFootballData();
  } else {
    console.warn(
      "APISPORTS_KEY no configurada: se omite la ingesta de API-Football."
    );
  }

  const teams = getAllTeams();
  const fixtures = getAllFixtures();

  const predictionsUpdated = recalculatePredictions(teams, fixtures);
  const probabilities = recalculateTournament(teams);
  const goldenBootCandidates = recalculateGoldenBoot(teams, probabilities);

  return {
    generatedAt: new Date().toISOString(),
    apiFootballUsed: apiFootball != null,
    apiFootball,
    predictionsUpdated,
    tournamentTeams: teams.length,
    goldenBootCandidates,
  };
}
