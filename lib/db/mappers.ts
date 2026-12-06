import type {
  Confederation,
  Fixture,
  FixtureStage,
  FixtureStatus,
  GoldenBootSnapshot,
  Team,
  TournamentSnapshot,
} from "@/lib/data/types";
import { doubleChanceProbs } from "@/lib/model/poisson";
import type { StoredPrediction } from "./repository";

/**
 * Mapeo de filas (snake_case, tal como las devuelven better-sqlite3 y
 * @libsql/client) a los tipos de dominio (camelCase) de lib/data/types.
 * Comparten estas funciones lib/db/repository.ts (SQLite local) y
 * lib/db/turso-repository.ts (libSQL en la nube): misma forma de fila,
 * mismo mapeo.
 */

export interface TeamRow {
  id: number;
  name: string;
  code: string;
  confederation: string;
  group_name: string;
  fifa_rank: number | null;
  is_host: number;
  api_football_id: number | null;
  attack_rating: number | null;
  defense_rating: number | null;
  form_rating: number | null;
  updated_at: string | null;
}

export interface FixtureRow {
  id: number;
  api_football_id: number | null;
  stage: string;
  group_name: string | null;
  matchday: number | null;
  home_team_id: number;
  away_team_id: number;
  venue: string | null;
  kickoff_at: string | null;
  status: string;
  home_goals: number | null;
  away_goals: number | null;
  updated_at: string | null;
}

export interface PredictionRow {
  id: number;
  fixture_id: number;
  created_at: string;
  lambda_home: number;
  lambda_away: number;
  prob_home: number;
  prob_draw: number;
  prob_away: number;
  prob_btts_yes: number;
  prob_over_15: number;
  prob_over_25: number;
  prob_over_35: number;
  top_scorelines: string;
  cards_data: string;
  corners_data: string;
  scorers_data: string;
  clean_sheet_home: number;
  clean_sheet_away: number;
}

export interface TournamentSnapshotRow {
  team_id: number;
  created_at: string;
  group_advance_prob: number;
  round_of_32_prob: number;
  round_of_16_prob: number;
  quarterfinal_prob: number;
  semifinal_prob: number;
  final_prob: number;
  champion_prob: number;
}

export interface GoldenBootSnapshotRow {
  player_id: number;
  created_at: string;
  expected_goals: number;
  win_prob: number;
  name: string;
  team_id: number;
}

export function mapTeam(row: TeamRow): Team {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    confederation: row.confederation as Confederation,
    groupName: row.group_name,
    fifaRank: row.fifa_rank,
    isHost: row.is_host === 1,
    apiFootballId: row.api_football_id,
    attackRating: row.attack_rating,
    defenseRating: row.defense_rating,
    formRating: row.form_rating,
    updatedAt: row.updated_at,
  };
}

export function mapFixture(row: FixtureRow): Fixture {
  return {
    id: row.id,
    apiFootballId: row.api_football_id,
    stage: row.stage as FixtureStage,
    groupName: row.group_name,
    matchday: row.matchday,
    homeTeamId: row.home_team_id,
    awayTeamId: row.away_team_id,
    venue: row.venue,
    kickoffAt: row.kickoff_at,
    status: row.status as FixtureStatus,
    homeGoals: row.home_goals,
    awayGoals: row.away_goals,
    updatedAt: row.updated_at,
  };
}

export function mapPrediction(row: PredictionRow): StoredPrediction {
  const outcome = {
    homeWin: row.prob_home,
    draw: row.prob_draw,
    awayWin: row.prob_away,
  };

  return {
    id: row.id,
    fixtureId: row.fixture_id,
    createdAt: row.created_at,
    lambdaHome: row.lambda_home,
    lambdaAway: row.lambda_away,
    outcome,
    doubleChance: doubleChanceProbs(outcome),
    overUnder: {
      line15: { line: 1.5, over: row.prob_over_15, under: 1 - row.prob_over_15 },
      line25: { line: 2.5, over: row.prob_over_25, under: 1 - row.prob_over_25 },
      line35: { line: 3.5, over: row.prob_over_35, under: 1 - row.prob_over_35 },
    },
    btts: { yes: row.prob_btts_yes, no: 1 - row.prob_btts_yes },
    topScorelines: JSON.parse(row.top_scorelines),
    cleanSheet: { home: row.clean_sheet_home, away: row.clean_sheet_away },
    cards: JSON.parse(row.cards_data),
    corners: JSON.parse(row.corners_data),
    scorers: JSON.parse(row.scorers_data),
  };
}

export function mapTournamentSnapshot(row: TournamentSnapshotRow): TournamentSnapshot {
  return {
    teamId: row.team_id,
    createdAt: row.created_at,
    groupAdvanceProb: row.group_advance_prob,
    round32Prob: row.round_of_32_prob,
    round16Prob: row.round_of_16_prob,
    quarterfinalProb: row.quarterfinal_prob,
    semifinalProb: row.semifinal_prob,
    finalProb: row.final_prob,
    championProb: row.champion_prob,
  };
}

export function mapGoldenBootSnapshot(row: GoldenBootSnapshotRow): GoldenBootSnapshot {
  return {
    playerId: row.player_id,
    playerName: row.name,
    teamId: row.team_id,
    createdAt: row.created_at,
    expectedGoals: row.expected_goals,
    winProb: row.win_prob,
  };
}
