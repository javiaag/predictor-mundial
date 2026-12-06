import { getDb } from "./client";
import type {
  Confederation,
  Fixture,
  FixtureStage,
  FixtureStatus,
  GoldenBootSnapshot,
  MatchStats,
  Player,
  Team,
  TournamentSnapshot,
} from "@/lib/data/types";
import type { Team2026Seed } from "@/lib/data/teams-2026";
import { doubleChanceProbs } from "@/lib/model/poisson";
import type { MatchPrediction } from "@/lib/model/predict";
import type { TournamentProbabilities } from "@/lib/model/montecarlo";
import type { GoldenBootResult } from "@/lib/model/goldenboot";

interface TeamRow {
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

interface FixtureRow {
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

function mapTeam(row: TeamRow): Team {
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

function mapFixture(row: FixtureRow): Fixture {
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

export function getAllTeams(): Team[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM teams ORDER BY group_name, fifa_rank ASC")
    .all() as TeamRow[];
  return rows.map(mapTeam);
}

export function getTeamById(id: number): Team | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM teams WHERE id = ?").get(id) as
    | TeamRow
    | undefined;
  return row ? mapTeam(row) : null;
}

export function getTeamsByGroup(groupName: string): Team[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM teams WHERE group_name = ? ORDER BY fifa_rank ASC")
    .all(groupName) as TeamRow[];
  return rows.map(mapTeam);
}

export function getGroupNames(): string[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT DISTINCT group_name FROM teams ORDER BY group_name")
    .all() as { group_name: string }[];
  return rows.map((r) => r.group_name);
}

/** Inserta o actualiza un equipo de la seed inicial, identificado por `code`. */
export function seedTeam(team: Team2026Seed): number {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO teams (name, code, confederation, group_name, fifa_rank, is_host, updated_at)
     VALUES (@name, @code, @confederation, @groupName, @fifaRank, @isHost, @updatedAt)
     ON CONFLICT(code) DO UPDATE SET
       name = excluded.name,
       confederation = excluded.confederation,
       group_name = excluded.group_name,
       fifa_rank = excluded.fifa_rank,
       is_host = excluded.is_host,
       updated_at = excluded.updated_at`
  ).run({
    name: team.name,
    code: team.code,
    confederation: team.confederation,
    groupName: team.groupName,
    fifaRank: team.fifaRank,
    isHost: team.isHost ? 1 : 0,
    updatedAt: now,
  });

  const row = db.prepare("SELECT id FROM teams WHERE code = ?").get(team.code) as {
    id: number;
  };
  return row.id;
}

export function getTeamByCode(code: string): Team | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM teams WHERE code = ?").get(code) as
    | TeamRow
    | undefined;
  return row ? mapTeam(row) : null;
}

export function getTeamByApiFootballId(apiFootballId: number): Team | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM teams WHERE api_football_id = ?")
    .get(apiFootballId) as TeamRow | undefined;
  return row ? mapTeam(row) : null;
}

/** Asocia un equipo con su id real de API-Football (ver lib/data/team-mapping.ts). */
export function setTeamApiFootballId(teamId: number, apiFootballId: number): void {
  const db = getDb();
  db.prepare("UPDATE teams SET api_football_id = ? WHERE id = ?").run(apiFootballId, teamId);
}

export function getAllFixtures(): Fixture[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM fixtures ORDER BY group_name, matchday, id")
    .all() as FixtureRow[];
  return rows.map(mapFixture);
}

export function getFixtureById(id: number): Fixture | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM fixtures WHERE id = ?").get(id) as
    | FixtureRow
    | undefined;
  return row ? mapFixture(row) : null;
}

export function getFixturesByGroup(groupName: string): Fixture[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM fixtures WHERE group_name = ? ORDER BY matchday, id"
    )
    .all(groupName) as FixtureRow[];
  return rows.map(mapFixture);
}

/** Busca un fixture de fase de grupos por el cruce de equipos, sin importar el orden local/visitante. */
export function findGroupFixtureByTeams(teamAId: number, teamBId: number): Fixture | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT * FROM fixtures WHERE stage = 'group'
       AND ((home_team_id = ? AND away_team_id = ?) OR (home_team_id = ? AND away_team_id = ?))`
    )
    .get(teamAId, teamBId, teamBId, teamAId) as FixtureRow | undefined;
  return row ? mapFixture(row) : null;
}

/** Actualiza un fixture existente con datos reales de API-Football (resultado, estado, horario, sede). */
export function updateFixtureFromApi(
  fixtureId: number,
  data: {
    apiFootballId: number;
    homeTeamId: number;
    awayTeamId: number;
    venue: string | null;
    kickoffAt: string | null;
    status: FixtureStatus;
    homeGoals: number | null;
    awayGoals: number | null;
  }
): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE fixtures SET
       api_football_id = @apiFootballId,
       home_team_id = @homeTeamId,
       away_team_id = @awayTeamId,
       venue = @venue,
       kickoff_at = @kickoffAt,
       status = @status,
       home_goals = @homeGoals,
       away_goals = @awayGoals,
       updated_at = @updatedAt
     WHERE id = @fixtureId`
  ).run({ ...data, fixtureId, updatedAt: now });
}

/** Fixtures terminados con id de API-Football pero sin estadisticas guardadas todavia. */
export function getFixturesMissingStats(): Fixture[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM fixtures
       WHERE status = 'finished' AND api_football_id IS NOT NULL
       AND id NOT IN (SELECT DISTINCT fixture_id FROM match_stats)`
    )
    .all() as FixtureRow[];
  return rows.map(mapFixture);
}

export type MatchStatsInput = Omit<MatchStats, "id">;

/** Inserta o actualiza las estadisticas de un equipo en un partido. */
export function upsertMatchStats(stats: MatchStatsInput): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO match_stats (
       fixture_id, team_id, corners, shots_total, shots_on_target,
       possession, fouls, yellow_cards, red_cards
     ) VALUES (
       @fixtureId, @teamId, @corners, @shotsTotal, @shotsOnTarget,
       @possession, @fouls, @yellowCards, @redCards
     )
     ON CONFLICT(fixture_id, team_id) DO UPDATE SET
       corners = excluded.corners,
       shots_total = excluded.shots_total,
       shots_on_target = excluded.shots_on_target,
       possession = excluded.possession,
       fouls = excluded.fouls,
       yellow_cards = excluded.yellow_cards,
       red_cards = excluded.red_cards`
  ).run({
    fixtureId: stats.fixtureId,
    teamId: stats.teamId,
    corners: stats.corners,
    shotsTotal: stats.shotsTotal,
    shotsOnTarget: stats.shotsOnTarget,
    possession: stats.possession,
    fouls: stats.fouls,
    yellowCards: stats.yellowCards,
    redCards: stats.redCards,
  });
}

export interface MatchEventInput {
  teamId: number | null;
  playerId: number | null;
  type: string;
  minute: number | null;
  detail: string | null;
}

/** Reemplaza todos los eventos guardados de un partido (idempotente: borra e inserta de nuevo). */
export function replaceMatchEvents(fixtureId: number, events: MatchEventInput[]): void {
  const db = getDb();
  const deleteStmt = db.prepare("DELETE FROM match_events WHERE fixture_id = ?");
  const insertStmt = db.prepare(
    `INSERT INTO match_events (fixture_id, team_id, player_id, type, minute, detail)
     VALUES (@fixtureId, @teamId, @playerId, @type, @minute, @detail)`
  );

  const tx = db.transaction((rows: MatchEventInput[]) => {
    deleteStmt.run(fixtureId);
    for (const event of rows) insertStmt.run({ fixtureId, ...event });
  });

  tx(events);
}

/** Actualiza los ratings derivados de datos historicos (los rellena el cron). */
export function updateTeamRatings(
  teamId: number,
  ratings: {
    attackRating?: number | null;
    defenseRating?: number | null;
    formRating?: number | null;
  }
): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE teams SET
       attack_rating = COALESCE(@attackRating, attack_rating),
       defense_rating = COALESCE(@defenseRating, defense_rating),
       form_rating = COALESCE(@formRating, form_rating),
       updated_at = @updatedAt
     WHERE id = @teamId`
  ).run({
    teamId,
    attackRating: ratings.attackRating ?? null,
    defenseRating: ratings.defenseRating ?? null,
    formRating: ratings.formRating ?? null,
    updatedAt: now,
  });
}

interface PlayerRow {
  id: number;
  team_id: number;
  name: string;
  position: string | null;
  api_football_id: number | null;
  goals_per_90: number | null;
  minutes_played: number | null;
  goals_total: number | null;
  updated_at: string | null;
}

function mapPlayer(row: PlayerRow): Player {
  return {
    id: row.id,
    teamId: row.team_id,
    name: row.name,
    position: row.position,
    apiFootballId: row.api_football_id,
    goalsPer90: row.goals_per_90,
    minutesPlayed: row.minutes_played,
    goalsTotal: row.goals_total,
    updatedAt: row.updated_at,
  };
}

export function getPlayersByTeam(teamId: number): Player[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM players WHERE team_id = ? ORDER BY goals_per_90 DESC")
    .all(teamId) as PlayerRow[];
  return rows.map(mapPlayer);
}

/** Jugadores con historial de goles registrado, base para la Bota de Oro. */
export function getPlayersWithGoals(): Player[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM players WHERE goals_per_90 IS NOT NULL AND goals_per_90 > 0")
    .all() as PlayerRow[];
  return rows.map(mapPlayer);
}

export function getPlayerByApiFootballId(apiFootballId: number): Player | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM players WHERE api_football_id = ?")
    .get(apiFootballId) as PlayerRow | undefined;
  return row ? mapPlayer(row) : null;
}

/** Inserta o actualiza un jugador identificado por su id de API-Football. */
export function upsertPlayerFromApi(player: {
  teamId: number;
  name: string;
  position: string | null;
  apiFootballId: number;
  goalsPer90: number | null;
  minutesPlayed: number | null;
  goalsTotal: number | null;
}): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO players (team_id, name, position, api_football_id, goals_per_90, minutes_played, goals_total, updated_at)
     VALUES (@teamId, @name, @position, @apiFootballId, @goalsPer90, @minutesPlayed, @goalsTotal, @updatedAt)
     ON CONFLICT(api_football_id) DO UPDATE SET
       team_id = excluded.team_id,
       name = excluded.name,
       position = excluded.position,
       goals_per_90 = excluded.goals_per_90,
       minutes_played = excluded.minutes_played,
       goals_total = excluded.goals_total,
       updated_at = excluded.updated_at`
  ).run({ ...player, updatedAt: now });
}

/** Crea un partido de fase de grupos si no existe ya ese cruce. */
export function seedGroupFixture(params: {
  groupName: string;
  matchday: number;
  homeTeamId: number;
  awayTeamId: number;
}): number {
  const db = getDb();
  const existing = db
    .prepare(
      `SELECT id FROM fixtures
       WHERE stage = 'group' AND home_team_id = ? AND away_team_id = ?`
    )
    .get(params.homeTeamId, params.awayTeamId) as { id: number } | undefined;
  if (existing) return existing.id;

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO fixtures (stage, group_name, matchday, home_team_id, away_team_id, status, updated_at)
       VALUES ('group', @groupName, @matchday, @homeTeamId, @awayTeamId, 'scheduled', @updatedAt)`
    )
    .run({ ...params, updatedAt: now });

  return Number(result.lastInsertRowid);
}

export interface StoredPrediction extends MatchPrediction {
  id: number;
  fixtureId: number;
  createdAt: string;
}

interface PredictionRow {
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

function mapPrediction(row: PredictionRow): StoredPrediction {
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

/** Guarda una nueva prediccion con timestamp (historico, nunca se sobreescribe). */
export function savePrediction(fixtureId: number, prediction: MatchPrediction): number {
  const db = getDb();
  const now = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO predictions (
         fixture_id, created_at, lambda_home, lambda_away,
         prob_home, prob_draw, prob_away, prob_btts_yes,
         prob_over_15, prob_over_25, prob_over_35,
         top_scorelines, cards_data, corners_data, scorers_data,
         clean_sheet_home, clean_sheet_away
       ) VALUES (
         @fixtureId, @createdAt, @lambdaHome, @lambdaAway,
         @probHome, @probDraw, @probAway, @probBttsYes,
         @probOver15, @probOver25, @probOver35,
         @topScorelines, @cardsData, @cornersData, @scorersData,
         @cleanSheetHome, @cleanSheetAway
       )`
    )
    .run({
      fixtureId,
      createdAt: now,
      lambdaHome: prediction.lambdaHome,
      lambdaAway: prediction.lambdaAway,
      probHome: prediction.outcome.homeWin,
      probDraw: prediction.outcome.draw,
      probAway: prediction.outcome.awayWin,
      probBttsYes: prediction.btts.yes,
      probOver15: prediction.overUnder.line15.over,
      probOver25: prediction.overUnder.line25.over,
      probOver35: prediction.overUnder.line35.over,
      topScorelines: JSON.stringify(prediction.topScorelines),
      cardsData: JSON.stringify(prediction.cards),
      cornersData: JSON.stringify(prediction.corners),
      scorersData: JSON.stringify(prediction.scorers),
      cleanSheetHome: prediction.cleanSheet.home,
      cleanSheetAway: prediction.cleanSheet.away,
    });

  return Number(result.lastInsertRowid);
}

export function getLatestPredictionByFixture(fixtureId: number): StoredPrediction | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT * FROM predictions WHERE fixture_id = ? ORDER BY created_at DESC, id DESC LIMIT 1`
    )
    .get(fixtureId) as PredictionRow | undefined;
  return row ? mapPrediction(row) : null;
}

/** La prediccion mas reciente de cada partido. */
export function getLatestPredictions(): StoredPrediction[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.* FROM predictions p
       INNER JOIN (
         SELECT fixture_id, MAX(id) AS max_id FROM predictions GROUP BY fixture_id
       ) latest ON latest.max_id = p.id`
    )
    .all() as PredictionRow[];
  return rows.map(mapPrediction);
}

interface TournamentSnapshotRow {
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

function mapTournamentSnapshot(row: TournamentSnapshotRow): TournamentSnapshot {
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

/** Guarda una nueva foto del Monte Carlo de torneo (un set de filas, un timestamp). */
export function saveTournamentSnapshots(probs: TournamentProbabilities[]): void {
  const db = getDb();
  const now = new Date().toISOString();

  const insert = db.prepare(
    `INSERT INTO tournament_snapshots (
       created_at, team_id, group_advance_prob, round_of_32_prob, round_of_16_prob,
       quarterfinal_prob, semifinal_prob, final_prob, champion_prob
     ) VALUES (
       @createdAt, @teamId, @groupAdvanceProb, @round32Prob, @round16Prob,
       @quarterfinalProb, @semifinalProb, @finalProb, @championProb
     )`
  );

  const insertAll = db.transaction((rows: TournamentProbabilities[]) => {
    for (const p of rows) insert.run({ createdAt: now, ...p });
  });

  insertAll(probs);
}

/** Ultima foto del Monte Carlo de torneo, ordenada por probabilidad de campeon. */
export function getLatestTournamentSnapshots(): TournamentSnapshot[] {
  const db = getDb();
  const latest = db
    .prepare(`SELECT MAX(created_at) AS created_at FROM tournament_snapshots`)
    .get() as { created_at: string | null };
  if (!latest.created_at) return [];

  const rows = db
    .prepare(
      `SELECT * FROM tournament_snapshots WHERE created_at = ? ORDER BY champion_prob DESC`
    )
    .all(latest.created_at) as TournamentSnapshotRow[];
  return rows.map(mapTournamentSnapshot);
}

/** Guarda una nueva foto de la Bota de Oro (un set de filas, un timestamp). */
export function saveGoldenBootSnapshots(results: GoldenBootResult[]): void {
  const db = getDb();
  const now = new Date().toISOString();

  const insert = db.prepare(
    `INSERT INTO golden_boot_snapshots (created_at, player_id, expected_goals, win_prob)
     VALUES (@createdAt, @playerId, @expectedGoals, @winProb)`
  );

  const insertAll = db.transaction((rows: GoldenBootResult[]) => {
    for (const r of rows) insert.run({ createdAt: now, ...r });
  });

  insertAll(results);
}

interface GoldenBootSnapshotRow {
  player_id: number;
  created_at: string;
  expected_goals: number;
  win_prob: number;
  name: string;
  team_id: number;
}

/** Top jugadores de la ultima foto de la Bota de Oro. */
export function getLatestGoldenBootSnapshots(limit = 10): GoldenBootSnapshot[] {
  const db = getDb();
  const latest = db
    .prepare(`SELECT MAX(created_at) AS created_at FROM golden_boot_snapshots`)
    .get() as { created_at: string | null };
  if (!latest.created_at) return [];

  const rows = db
    .prepare(
      `SELECT g.player_id, g.created_at, g.expected_goals, g.win_prob, p.name, p.team_id
       FROM golden_boot_snapshots g
       JOIN players p ON p.id = g.player_id
       WHERE g.created_at = ?
       ORDER BY g.win_prob DESC
       LIMIT ?`
    )
    .all(latest.created_at, limit) as GoldenBootSnapshotRow[];

  return rows.map((row) => ({
    playerId: row.player_id,
    playerName: row.name,
    teamId: row.team_id,
    createdAt: row.created_at,
    expectedGoals: row.expected_goals,
    winProb: row.win_prob,
  }));
}
