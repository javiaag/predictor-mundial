import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import {
  mapFixture,
  mapPrediction,
  mapTeam,
  mapTournamentSnapshot,
  type FixtureRow,
  type PredictionRow,
  type TeamRow,
  type TournamentSnapshotRow,
} from "@/lib/db/mappers";
import type {
  ArchivedGoal,
  Fixture,
  FixtureResultDetail,
  FixtureStage,
  PredictionHistoryEntry,
  Team,
} from "@/lib/data/types";

/**
 * Congela el proyecto ya terminado el Mundial: genera lib/data/archive/*.json,
 * que es lo unico que lee la web en produccion (lib/db/static-repository.ts).
 *
 * Entradas:
 * - data/mundial.db (SQLite local, solo lectura): equipos, las 864
 *   predicciones guardadas el 10 y 11 de junio de 2026 y las 12 fotos del
 *   Monte Carlo de torneo, todas anteriores al primer partido.
 * - data/sources/openfootball-worldcup-2026.json: resultados reales de los
 *   104 partidos (https://github.com/openfootball/worldcup.json, dominio
 *   publico). Sustituye a API-Football, cuya cuenta quedo suspendida el
 *   21/06/2026.
 *
 * Uso: pnpm archive:export
 */

const ROOT = process.cwd();
const DB_PATH = path.resolve(ROOT, process.env.DATABASE_PATH ?? "./data/mundial.db");
const SOURCE_PATH = path.resolve(ROOT, "data/sources/openfootball-worldcup-2026.json");
const OUT_DIR = path.resolve(ROOT, "lib/data/archive");

/** Nombre en la base de datos (espanol, sin tildes) a nombre en openfootball. */
const OPENFOOTBALL_NAMES: Record<string, string> = {
  Sudafrica: "South Africa",
  "Corea del Sur": "South Korea",
  Chequia: "Czech Republic",
  Suiza: "Switzerland",
  "Bosnia y Herzegovina": "Bosnia & Herzegovina",
  Catar: "Qatar",
  Brasil: "Brazil",
  Escocia: "Scotland",
  Marruecos: "Morocco",
  "Estados Unidos": "USA",
  Turquia: "Turkey",
  Alemania: "Germany",
  Curazao: "Curaçao",
  "Costa de Marfil": "Ivory Coast",
  "Paises Bajos": "Netherlands",
  Suecia: "Sweden",
  Tunez: "Tunisia",
  Japon: "Japan",
  Belgica: "Belgium",
  Egipto: "Egypt",
  "Nueva Zelanda": "New Zealand",
  Espana: "Spain",
  "Cabo Verde": "Cape Verde",
  "Arabia Saudita": "Saudi Arabia",
  Francia: "France",
  Irak: "Iraq",
  Noruega: "Norway",
  Argelia: "Algeria",
  Jordania: "Jordan",
  "RD Congo": "DR Congo",
  Inglaterra: "England",
  Croacia: "Croatia",
};

/** Nombre para mostrar: la DB guardo los nombres sin tildes. */
const DISPLAY_NAMES: Record<string, string> = {
  Mexico: "México",
  Sudafrica: "Sudáfrica",
  Canada: "Canadá",
  Haiti: "Haití",
  Turquia: "Turquía",
  "Paises Bajos": "Países Bajos",
  Japon: "Japón",
  Tunez: "Túnez",
  Belgica: "Bélgica",
  Iran: "Irán",
  Espana: "España",
  Uzbekistan: "Uzbekistán",
  Panama: "Panamá",
};

const KNOCKOUT_ROUNDS: Record<string, FixtureStage> = {
  "Round of 32": "round_of_32",
  "Round of 16": "round_of_16",
  "Quarter-final": "quarterfinal",
  "Semi-final": "semifinal",
  "Match for third place": "third_place",
  Final: "final",
};

interface OpenFootballGoal {
  name: string;
  minute: string;
  penalty?: boolean;
  owngoal?: boolean;
}

interface OpenFootballMatch {
  round: string;
  num?: number;
  date: string;
  time: string;
  team1: string;
  team2: string;
  score: { ft: [number, number]; et?: [number, number]; p?: [number, number] };
  goals1?: OpenFootballGoal[];
  goals2?: OpenFootballGoal[];
  group?: string;
  ground?: string;
}

function fail(message: string): never {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

/** "2026-06-11" + "13:00 UTC-6" a "2026-06-11T19:00:00+00:00" (mismo formato que la DB). */
function toUtcKickoff(date: string, time: string): string {
  const match = /^(\d{2}):(\d{2}) UTC([+-]\d{1,2})$/.exec(time);
  if (!match) fail(`Hora no reconocida: ${time}`);
  const [, hh, mm, offset] = match;
  const sign = offset.startsWith("-") ? "-" : "+";
  const abs = String(Math.abs(Number(offset))).padStart(2, "0");
  const instant = new Date(`${date}T${hh}:${mm}:00${sign}${abs}:00`);
  return instant.toISOString().replace(".000Z", "+00:00");
}

function buildResult(
  match: OpenFootballMatch,
  homeId: number,
  awayId: number,
  swapped: boolean
): { homeGoals: number; awayGoals: number; result: FixtureResultDetail } {
  const orient = (pair: [number, number]) =>
    swapped ? { home: pair[1], away: pair[0] } : { home: pair[0], away: pair[1] };

  const regularTime = orient(match.score.ft);
  const afterExtraTime = match.score.et ? orient(match.score.et) : regularTime;
  const penalties = match.score.p ? orient(match.score.p) : null;

  let winnerTeamId: number | null = null;
  if (afterExtraTime.home !== afterExtraTime.away) {
    winnerTeamId = afterExtraTime.home > afterExtraTime.away ? homeId : awayId;
  } else if (penalties) {
    winnerTeamId = penalties.home > penalties.away ? homeId : awayId;
  }

  // En openfootball, goals1/goals2 son los goles que suben al marcador de
  // team1/team2 (un autogol aparece en la lista del equipo beneficiado).
  const team1Id = swapped ? awayId : homeId;
  const team2Id = swapped ? homeId : awayId;
  const toGoal = (teamId: number) => (g: OpenFootballGoal): ArchivedGoal => ({
    teamId,
    name: g.name,
    minute: g.minute,
    penalty: Boolean(g.penalty),
    ownGoal: Boolean(g.owngoal),
  });
  const goals = [
    ...(match.goals1 ?? []).map(toGoal(team1Id)),
    ...(match.goals2 ?? []).map(toGoal(team2Id)),
  ];

  const expectedGoals = afterExtraTime.home + afterExtraTime.away;
  if (goals.length !== expectedGoals) {
    console.warn(
      `AVISO: ${match.team1}-${match.team2}: ${goals.length} goles listados, marcador suma ${expectedGoals}`
    );
  }

  return {
    homeGoals: afterExtraTime.home,
    awayGoals: afterExtraTime.away,
    result: {
      decidedBy: penalties ? "penalties" : match.score.et ? "extra_time" : "regular",
      regularTime,
      penalties,
      winnerTeamId,
      goals,
    },
  };
}

function writeJson(fileName: string, data: unknown): void {
  fs.writeFileSync(path.join(OUT_DIR, fileName), JSON.stringify(data, null, 2) + "\n");
}

function main() {
  if (!fs.existsSync(DB_PATH)) fail(`No existe ${DB_PATH}`);
  const db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
  const source = JSON.parse(fs.readFileSync(SOURCE_PATH, "utf8")) as {
    matches: OpenFootballMatch[];
  };
  const generatedAt = new Date().toISOString();

  // Equipos (estado del 11/06/2026, el que usaron las predicciones).
  const teams: Team[] = (db.prepare("SELECT * FROM teams ORDER BY id").all() as TeamRow[]).map(
    mapTeam
  );
  const teamByOpenFootballName = new Map<string, Team>();
  for (const team of teams) {
    teamByOpenFootballName.set(OPENFOOTBALL_NAMES[team.name] ?? team.name, team);
  }
  const teamFor = (name: string): Team =>
    teamByOpenFootballName.get(name) ?? fail(`Equipo de openfootball sin mapear: ${name}`);

  if (source.matches.length !== 104) fail(`Se esperaban 104 partidos, hay ${source.matches.length}`);
  for (const m of source.matches) {
    teamFor(m.team1);
    teamFor(m.team2);
  }

  // Fase de grupos: partidos de la DB + resultado real.
  const dbFixtures = (
    db.prepare("SELECT * FROM fixtures ORDER BY id").all() as FixtureRow[]
  ).map(mapFixture);
  if (dbFixtures.length !== 72) fail(`Se esperaban 72 partidos de grupos, hay ${dbFixtures.length}`);

  const groupSource = source.matches.filter((m) => !KNOCKOUT_ROUNDS[m.round]);
  const used = new Set<OpenFootballMatch>();
  const fixtures: Fixture[] = [];
  let kickoffMismatches = 0;

  for (const fixture of dbFixtures) {
    const home = teams.find((t) => t.id === fixture.homeTeamId)!;
    const away = teams.find((t) => t.id === fixture.awayTeamId)!;
    const match = groupSource.find(
      (m) =>
        (teamFor(m.team1).id === home.id && teamFor(m.team2).id === away.id) ||
        (teamFor(m.team1).id === away.id && teamFor(m.team2).id === home.id)
    );
    if (!match) fail(`Sin resultado para ${home.name}-${away.name}`);
    if (used.has(match)) fail(`Partido duplicado: ${match.team1}-${match.team2}`);
    used.add(match);

    const swapped = teamFor(match.team1).id !== home.id;
    const kickoff = toUtcKickoff(match.date, match.time);
    if (fixture.kickoffAt && Date.parse(fixture.kickoffAt) !== Date.parse(kickoff)) {
      kickoffMismatches += 1;
      console.warn(
        `AVISO: hora distinta en ${home.name}-${away.name}: DB ${fixture.kickoffAt}, openfootball ${kickoff}`
      );
    }

    const { homeGoals, awayGoals, result } = buildResult(match, home.id, away.id, swapped);
    fixtures.push({
      ...fixture,
      status: "finished",
      homeGoals,
      awayGoals,
      updatedAt: null,
      result,
    });
  }

  // La jornada guardada en la DB no seguia el calendario real (habia "J1"
  // jugadas despues de "J2"). Se recalcula por orden cronologico dentro de
  // cada grupo: 2 partidos por jornada, y cada equipo juega una vez en cada una.
  for (const groupName of new Set(fixtures.map((f) => f.groupName))) {
    const groupFixtures = fixtures
      .filter((f) => f.groupName === groupName)
      .sort((a, b) => Date.parse(a.kickoffAt!) - Date.parse(b.kickoffAt!) || a.id - b.id);
    if (groupFixtures.length !== 6) fail(`Grupo ${groupName}: ${groupFixtures.length} partidos`);
    groupFixtures.forEach((f, i) => (f.matchday = Math.floor(i / 2) + 1));
    for (const matchday of [1, 2, 3]) {
      const teamsInMatchday = groupFixtures
        .filter((f) => f.matchday === matchday)
        .flatMap((f) => [f.homeTeamId, f.awayTeamId]);
      if (new Set(teamsInMatchday).size !== 4) {
        fail(`Grupo ${groupName}, jornada ${matchday}: algun equipo juega dos veces`);
      }
    }
  }

  // Eliminatorias: no existian en la DB (el cuadro no se conocia). Se usan
  // los numeros oficiales de partido (73 a 104) como id.
  for (const match of source.matches.filter((m) => KNOCKOUT_ROUNDS[m.round])) {
    if (!match.num) fail(`Partido de eliminatoria sin numero: ${match.team1}-${match.team2}`);
    if (fixtures.some((f) => f.id === match.num)) fail(`Id ${match.num} ya usado`);
    const home = teamFor(match.team1);
    const away = teamFor(match.team2);
    const { homeGoals, awayGoals, result } = buildResult(match, home.id, away.id, false);
    fixtures.push({
      id: match.num,
      apiFootballId: null,
      stage: KNOCKOUT_ROUNDS[match.round],
      groupName: null,
      matchday: null,
      homeTeamId: home.id,
      awayTeamId: away.id,
      venue: match.ground ?? null,
      kickoffAt: toUtcKickoff(match.date, match.time),
      status: "finished",
      homeGoals,
      awayGoals,
      updatedAt: null,
      result,
    });
  }
  fixtures.sort((a, b) => a.id - b.id);

  // Predicciones: la ultima guardada ANTES del inicio de cada partido.
  const predictionRows = db
    .prepare("SELECT * FROM predictions ORDER BY created_at, id")
    .all() as PredictionRow[];
  const kickoffById = new Map(fixtures.map((f) => [f.id, Date.parse(f.kickoffAt!)]));

  const preMatch = new Map<number, PredictionRow>();
  for (const row of predictionRows) {
    const kickoff = kickoffById.get(row.fixture_id);
    if (kickoff === undefined) fail(`Prediccion de un partido inexistente: ${row.fixture_id}`);
    if (Date.parse(row.created_at) >= kickoff) continue;
    preMatch.set(row.fixture_id, row); // filas ordenadas: gana la mas reciente
  }
  const predictions = Array.from(preMatch.values())
    .map(mapPrediction)
    .sort((a, b) => a.fixtureId - b.fixtureId);
  if (predictions.length !== 72) fail(`Predicciones previas: ${predictions.length} de 72`);

  const history: PredictionHistoryEntry[] = predictionRows.map((row) => ({
    fixtureId: row.fixture_id,
    createdAt: row.created_at,
    lambdaHome: row.lambda_home,
    lambdaAway: row.lambda_away,
    homeWin: row.prob_home,
    draw: row.prob_draw,
    awayWin: row.prob_away,
    bttsYes: row.prob_btts_yes,
    over25: row.prob_over_25,
  }));

  // Fotos del Monte Carlo de torneo (todas previas al torneo).
  const tournamentSnapshots = (
    db
      .prepare("SELECT * FROM tournament_snapshots ORDER BY created_at, champion_prob DESC")
      .all() as TournamentSnapshotRow[]
  ).map(mapTournamentSnapshot);

  const firstKickoff = Math.min(...Array.from(kickoffById.values()));
  if (tournamentSnapshots.some((s) => Date.parse(s.createdAt) >= firstKickoff)) {
    fail("Hay fotos de torneo posteriores al primer partido");
  }

  const displayTeams = teams.map((t) => ({ ...t, name: DISPLAY_NAMES[t.name] ?? t.name }));

  fs.mkdirSync(OUT_DIR, { recursive: true });
  writeJson("teams.json", displayTeams);
  writeJson("fixtures.json", fixtures);
  writeJson("predictions.json", predictions);
  writeJson("predictions-history.json", history);
  writeJson("tournament-snapshots.json", tournamentSnapshots);
  writeJson("meta.json", {
    generatedAt,
    tournamentEnd: "2026-07-19",
    sources: {
      predictions:
        "SQLite local del proyecto (data/mundial.db): predicciones guardadas el 10 y 11 de junio de 2026, antes del primer partido.",
      results:
        "openfootball/worldcup.json (dominio publico): https://github.com/openfootball/worldcup.json",
    },
    counts: {
      teams: teams.length,
      fixtures: fixtures.length,
      preMatchPredictions: predictions.length,
      predictionHistory: history.length,
      tournamentSnapshotRuns: new Set(tournamentSnapshots.map((s) => s.createdAt)).size,
    },
    notes: [
      "Solo los 72 partidos de fase de grupos tienen prediccion guardada antes de jugarse.",
      "Los 32 partidos de eliminatorias no tienen prediccion: el cuadro no se conocia al guardar.",
      "No hay fotos de la Bota de Oro anteriores al torneo.",
    ],
  });

  console.log(
    `Archivo escrito en ${OUT_DIR}: ${teams.length} equipos, ${fixtures.length} partidos, ` +
      `${predictions.length} predicciones previas, ${history.length} en el historico, ` +
      `${tournamentSnapshots.length} filas de torneo. Horas distintas: ${kickoffMismatches}.`
  );
}

main();
