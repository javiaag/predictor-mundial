import { apiFootballGet } from "./api-football";
import { API_FOOTBALL_TEAM_IDS, WORLD_CUP_LEAGUE_ID, WORLD_CUP_SEASON } from "./team-mapping";
import type { FixtureStatus } from "./types";
import {
  getAllTeams,
  getFixturesMissingStats,
  getPlayerByApiFootballId,
  getTeamByApiFootballId,
  findGroupFixtureByTeams,
  replaceMatchEvents,
  setTeamApiFootballId,
  updateFixtureFromApi,
  updateTeamRatings,
  upsertMatchStats,
  upsertPlayerFromApi,
  type MatchEventInput,
} from "@/lib/db/repository";

/**
 * Pausa entre llamadas sucesivas a API-Football dentro de un mismo loop
 * (forma reciente por equipo, estadisticas por partido). El plan Pro permite
 * mucho mas que esto, pero evitamos bucles agresivos para no disparar el
 * firewall de la API.
 */
const REQUEST_DELAY_MS = 350;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const FINISHED_STATUSES = new Set(["FT", "AET", "PEN"]);
const LIVE_STATUSES = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT", "SUSP"]);

function mapApiStatus(short: string): FixtureStatus {
  if (FINISHED_STATUSES.has(short)) return "finished";
  if (LIVE_STATUSES.has(short)) return "live";
  return "scheduled";
}

/**
 * Aplica el mapeo estatico de lib/data/team-mapping.ts: asocia cada equipo
 * del seed con su id real de API-Football. No hace llamadas a la red.
 */
export interface TeamIdSyncSummary {
  teamsLinked: number;
}

export function syncTeamApiFootballIds(): TeamIdSyncSummary {
  const teams = getAllTeams();
  let teamsLinked = 0;

  for (const team of teams) {
    const apiId = API_FOOTBALL_TEAM_IDS[team.code];
    if (apiId == null) continue;
    if (team.apiFootballId !== apiId) {
      setTeamApiFootballId(team.id, apiId);
    }
    teamsLinked += 1;
  }

  return { teamsLinked };
}

interface ApiFixtureItem {
  fixture: {
    id: number;
    date: string;
    venue: { name: string | null; city: string | null };
    status: { short: string };
  };
  teams: {
    home: { id: number };
    away: { id: number };
  };
  goals: { home: number | null; away: number | null };
}

interface ApiFixturesResponse {
  response: ApiFixtureItem[];
}

/**
 * Trae el calendario y resultados de la Copa del Mundo 2026 (GET /fixtures)
 * y actualiza los partidos de fase de grupos del seed que coinciden por
 * cruce de equipos. Los partidos de eliminatorias todavia no tienen equipos
 * asignados en API-Football al inicio del torneo, asi que se omiten hasta
 * que existan en nuestra tabla de fixtures.
 */
export interface FixturesSyncSummary {
  totalFromApi: number;
  matched: number;
  finished: number;
  live: number;
}

export async function syncFixtures(): Promise<FixturesSyncSummary> {
  const data = await apiFootballGet<ApiFixturesResponse>(
    "/fixtures",
    { league: String(WORLD_CUP_LEAGUE_ID), season: String(WORLD_CUP_SEASON) },
    { ttlSeconds: 60 * 60 }
  );

  let matched = 0;
  let finished = 0;
  let live = 0;

  for (const item of data.response) {
    const home = getTeamByApiFootballId(item.teams.home.id);
    const away = getTeamByApiFootballId(item.teams.away.id);
    if (!home || !away) continue;

    const fixture = findGroupFixtureByTeams(home.id, away.id);
    if (!fixture) continue;

    const status = mapApiStatus(item.fixture.status.short);
    updateFixtureFromApi(fixture.id, {
      apiFootballId: item.fixture.id,
      homeTeamId: home.id,
      awayTeamId: away.id,
      venue: item.fixture.venue.name
        ? [item.fixture.venue.name, item.fixture.venue.city].filter(Boolean).join(", ")
        : null,
      kickoffAt: item.fixture.date,
      status,
      homeGoals: item.goals.home,
      awayGoals: item.goals.away,
    });

    matched += 1;
    if (status === "finished") finished += 1;
    if (status === "live") live += 1;
  }

  return { totalFromApi: data.response.length, matched, finished, live };
}

interface ApiStandingRow {
  team: { id: number };
  group: string;
  all: { played: number };
}

interface ApiStandingsResponse {
  response: { league: { standings: ApiStandingRow[][] } }[];
}

/**
 * Trae las clasificaciones de grupo (GET /standings). Por ahora solo se cachea
 * y se reporta: el modelo proyecta su propia clasificacion via Monte Carlo
 * (lib/model/montecarlo.ts), esto sirve para confirmar que datos reales hay
 * disponibles. Al inicio del torneo es normal que "played" sea 0 para todos.
 */
export interface StandingsSyncSummary {
  groups: number;
  teamsWithPlayedMatches: number;
}

export async function syncStandings(): Promise<StandingsSyncSummary> {
  const data = await apiFootballGet<ApiStandingsResponse>(
    "/standings",
    { league: String(WORLD_CUP_LEAGUE_ID), season: String(WORLD_CUP_SEASON) },
    { ttlSeconds: 60 * 60 }
  );

  const groups = data.response[0]?.league.standings ?? [];
  let teamsWithPlayedMatches = 0;
  for (const group of groups) {
    for (const row of group) {
      if (row.all.played > 0) teamsWithPlayedMatches += 1;
    }
  }

  return { groups: groups.length, teamsWithPlayedMatches };
}

interface ApiTeamFixtureItem {
  fixture: { status: { short: string } };
  teams: { home: { id: number }; away: { id: number } };
  goals: { home: number | null; away: number | null };
}

interface ApiTeamFixturesResponse {
  response: ApiTeamFixtureItem[];
}

/** Igual que BASE_GOALS en lib/model/lambda.ts: 1.0 = ataque/defensa promedio. */
const RATING_REFERENCE_GOALS = 1.35;
const RATING_MIN = 0.5;
const RATING_MAX = 1.8;
const RECENT_MATCHES = 10;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Para cada equipo con id de API-Football, trae sus ultimos partidos
 * (cualquier competencia: amistosos, eliminatorias, etc.) y deriva
 * attack_rating, defense_rating y form_rating para lib/model/lambda.ts.
 * Un request por equipo, con pausa entre cada uno.
 */
export interface TeamFormSyncSummary {
  teamsUpdated: number;
  teamsWithoutRecentMatches: number;
}

export async function syncTeamForm(): Promise<TeamFormSyncSummary> {
  const teams = getAllTeams().filter((t) => t.apiFootballId != null);
  let teamsUpdated = 0;
  let teamsWithoutRecentMatches = 0;

  for (const team of teams) {
    const data = await apiFootballGet<ApiTeamFixturesResponse>(
      "/fixtures",
      { team: String(team.apiFootballId), last: String(RECENT_MATCHES) },
      { ttlSeconds: 6 * 60 * 60 }
    );

    const finished = data.response.filter((f) => FINISHED_STATUSES.has(f.fixture.status.short));

    if (finished.length === 0) {
      teamsWithoutRecentMatches += 1;
    } else {
      let goalsFor = 0;
      let goalsAgainst = 0;
      let points = 0;

      for (const f of finished) {
        const isHome = f.teams.home.id === team.apiFootballId;
        const gf = (isHome ? f.goals.home : f.goals.away) ?? 0;
        const ga = (isHome ? f.goals.away : f.goals.home) ?? 0;
        goalsFor += gf;
        goalsAgainst += ga;
        if (gf > ga) points += 3;
        else if (gf === ga) points += 1;
      }

      const n = finished.length;
      updateTeamRatings(team.id, {
        attackRating: clamp(goalsFor / n / RATING_REFERENCE_GOALS, RATING_MIN, RATING_MAX),
        defenseRating: clamp(goalsAgainst / n / RATING_REFERENCE_GOALS, RATING_MIN, RATING_MAX),
        formRating: clamp((points / n / 3) * 2 - 1, -1, 1),
      });
      teamsUpdated += 1;
    }

    await sleep(REQUEST_DELAY_MS);
  }

  return { teamsUpdated, teamsWithoutRecentMatches };
}

interface ApiTopScorerItem {
  player: { id: number; name: string };
  statistics: {
    team: { id: number };
    games: { position: string | null; minutes: number | null };
    goals: { total: number | null };
  }[];
}

interface ApiTopScorersResponse {
  response: ApiTopScorerItem[];
}

/**
 * Trae la tabla de goleadores del torneo (GET /players/topscorers) y guarda
 * goals_per_90 por jugador para lib/model/scorers.ts y goldenboot.ts. Al
 * inicio del torneo, antes de que se jueguen partidos, esta lista viene
 * vacia: se omite sin romper nada.
 */
export interface TopScorersSyncSummary {
  playersUpdated: number;
}

export async function syncTopScorers(): Promise<TopScorersSyncSummary> {
  const data = await apiFootballGet<ApiTopScorersResponse>(
    "/players/topscorers",
    { league: String(WORLD_CUP_LEAGUE_ID), season: String(WORLD_CUP_SEASON) },
    { ttlSeconds: 60 * 60 }
  );

  let playersUpdated = 0;

  for (const item of data.response) {
    const stats = item.statistics[0];
    if (!stats) continue;

    const team = getTeamByApiFootballId(stats.team.id);
    if (!team) continue;

    const minutes = stats.games.minutes ?? 0;
    const goals = stats.goals.total ?? 0;

    upsertPlayerFromApi({
      teamId: team.id,
      name: item.player.name,
      position: stats.games.position,
      apiFootballId: item.player.id,
      goalsPer90: minutes > 0 ? (goals / minutes) * 90 : 0,
      minutesPlayed: minutes,
      goalsTotal: goals,
    });
    playersUpdated += 1;
  }

  return { playersUpdated };
}

interface ApiFixtureStatItem {
  team: { id: number };
  statistics: { type: string; value: number | string | null }[];
}

interface ApiFixtureStatsResponse {
  response: ApiFixtureStatItem[];
}

interface ApiFixtureEventItem {
  time: { elapsed: number | null };
  team: { id: number } | null;
  player: { id: number | null; name: string | null };
  type: string;
  detail: string | null;
}

interface ApiFixtureEventsResponse {
  response: ApiFixtureEventItem[];
}

function findStatValue(
  stats: { type: string; value: number | string | null }[],
  type: string
): number | null {
  const stat = stats.find((s) => s.type === type);
  if (!stat || stat.value == null) return null;
  if (typeof stat.value === "number") return stat.value;
  const parsed = parseFloat(stat.value.replace("%", ""));
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Para partidos terminados que aun no tienen estadisticas guardadas, trae
 * corners/tarjetas/tiros (GET /fixtures/statistics) y los eventos
 * (GET /fixtures/events: goles, tarjetas con minuto). Al inicio del torneo,
 * con pocos o ningun partido jugado, esta lista viene vacia.
 */
export interface MatchStatsSyncSummary {
  fixturesProcessed: number;
}

export async function syncMatchStatsAndEvents(): Promise<MatchStatsSyncSummary> {
  const fixtures = getFixturesMissingStats();
  let fixturesProcessed = 0;

  for (const fixture of fixtures) {
    if (!fixture.apiFootballId) continue;

    const stats = await apiFootballGet<ApiFixtureStatsResponse>(
      "/fixtures/statistics",
      { fixture: String(fixture.apiFootballId) },
      { ttlSeconds: 7 * 24 * 60 * 60 }
    );
    await sleep(REQUEST_DELAY_MS);

    for (const teamStats of stats.response) {
      const team = getTeamByApiFootballId(teamStats.team.id);
      if (!team) continue;

      upsertMatchStats({
        fixtureId: fixture.id,
        teamId: team.id,
        corners: findStatValue(teamStats.statistics, "Corner Kicks"),
        shotsTotal: findStatValue(teamStats.statistics, "Total Shots"),
        shotsOnTarget: findStatValue(teamStats.statistics, "Shots on Goal"),
        possession: findStatValue(teamStats.statistics, "Ball Possession"),
        fouls: findStatValue(teamStats.statistics, "Fouls"),
        yellowCards: findStatValue(teamStats.statistics, "Yellow Cards"),
        redCards: findStatValue(teamStats.statistics, "Red Cards"),
      });
    }

    const events = await apiFootballGet<ApiFixtureEventsResponse>(
      "/fixtures/events",
      { fixture: String(fixture.apiFootballId) },
      { ttlSeconds: 7 * 24 * 60 * 60 }
    );
    await sleep(REQUEST_DELAY_MS);

    const mappedEvents: MatchEventInput[] = events.response.map((event) => {
      const team = event.team ? getTeamByApiFootballId(event.team.id) : null;
      const player = event.player.id ? getPlayerByApiFootballId(event.player.id) : null;
      return {
        teamId: team?.id ?? null,
        playerId: player?.id ?? null,
        type: event.type,
        minute: event.time.elapsed,
        detail: event.detail,
      };
    });
    replaceMatchEvents(fixture.id, mappedEvents);

    fixturesProcessed += 1;
  }

  return { fixturesProcessed };
}

export interface ApiFootballIngestSummary {
  teamIds: TeamIdSyncSummary;
  fixtures: FixturesSyncSummary;
  standings: StandingsSyncSummary;
  teamForm: TeamFormSyncSummary;
  topScorers: TopScorersSyncSummary;
  matchStats: MatchStatsSyncSummary;
}

/**
 * Orquesta toda la ingesta diaria desde API-Football: mapeo de equipos,
 * fixtures/resultados, clasificaciones, forma reciente, goleadores y
 * estadisticas de partido. Cada paso maneja con elegancia el caso
 * "200 con results vacio" (normal antes de que se jueguen partidos).
 */
export async function ingestApiFootballData(): Promise<ApiFootballIngestSummary> {
  const teamIds = syncTeamApiFootballIds();
  const fixtures = await syncFixtures();
  await sleep(REQUEST_DELAY_MS);
  const standings = await syncStandings();
  await sleep(REQUEST_DELAY_MS);
  const teamForm = await syncTeamForm();
  const topScorers = await syncTopScorers();
  await sleep(REQUEST_DELAY_MS);
  const matchStats = await syncMatchStatsAndEvents();

  return { teamIds, fixtures, standings, teamForm, topScorers, matchStats };
}
