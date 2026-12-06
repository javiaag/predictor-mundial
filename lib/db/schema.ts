/**
 * Schema SQLite. Tres capas: ingesta (data cruda), modelo (math puro), presentacion (UI).
 * Esta tabla la consume lib/db/client.ts via db.exec() al abrir la conexion.
 */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS teams (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  confederation TEXT NOT NULL,
  group_name TEXT NOT NULL,
  fifa_rank INTEGER,
  is_host INTEGER NOT NULL DEFAULT 0,
  api_football_id INTEGER UNIQUE,
  attack_rating REAL,
  defense_rating REAL,
  form_rating REAL,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY,
  team_id INTEGER NOT NULL REFERENCES teams(id),
  name TEXT NOT NULL,
  position TEXT,
  api_football_id INTEGER UNIQUE,
  goals_per_90 REAL,
  minutes_played INTEGER,
  goals_total INTEGER,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_players_team ON players(team_id);

CREATE TABLE IF NOT EXISTS fixtures (
  id INTEGER PRIMARY KEY,
  api_football_id INTEGER UNIQUE,
  stage TEXT NOT NULL,
  group_name TEXT,
  matchday INTEGER,
  home_team_id INTEGER NOT NULL REFERENCES teams(id),
  away_team_id INTEGER NOT NULL REFERENCES teams(id),
  venue TEXT,
  kickoff_at TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  home_goals INTEGER,
  away_goals INTEGER,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_fixtures_group ON fixtures(group_name);
CREATE INDEX IF NOT EXISTS idx_fixtures_status ON fixtures(status);

CREATE TABLE IF NOT EXISTS match_events (
  id INTEGER PRIMARY KEY,
  fixture_id INTEGER NOT NULL REFERENCES fixtures(id),
  team_id INTEGER REFERENCES teams(id),
  player_id INTEGER REFERENCES players(id),
  type TEXT NOT NULL,
  minute INTEGER,
  detail TEXT
);

CREATE INDEX IF NOT EXISTS idx_match_events_fixture ON match_events(fixture_id);

CREATE TABLE IF NOT EXISTS match_stats (
  id INTEGER PRIMARY KEY,
  fixture_id INTEGER NOT NULL REFERENCES fixtures(id),
  team_id INTEGER NOT NULL REFERENCES teams(id),
  corners INTEGER,
  shots_total INTEGER,
  shots_on_target INTEGER,
  possession REAL,
  fouls INTEGER,
  yellow_cards INTEGER,
  red_cards INTEGER,
  UNIQUE(fixture_id, team_id)
);

CREATE TABLE IF NOT EXISTS predictions (
  id INTEGER PRIMARY KEY,
  fixture_id INTEGER NOT NULL REFERENCES fixtures(id),
  created_at TEXT NOT NULL,
  lambda_home REAL NOT NULL,
  lambda_away REAL NOT NULL,
  prob_home REAL NOT NULL,
  prob_draw REAL NOT NULL,
  prob_away REAL NOT NULL,
  prob_btts_yes REAL NOT NULL,
  prob_over_15 REAL NOT NULL,
  prob_over_25 REAL NOT NULL,
  prob_over_35 REAL NOT NULL,
  top_scorelines TEXT NOT NULL,
  cards_data TEXT NOT NULL,
  corners_data TEXT NOT NULL,
  scorers_data TEXT NOT NULL,
  clean_sheet_home REAL NOT NULL,
  clean_sheet_away REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_predictions_fixture ON predictions(fixture_id);
CREATE INDEX IF NOT EXISTS idx_predictions_created ON predictions(created_at);

CREATE TABLE IF NOT EXISTS tournament_snapshots (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL,
  team_id INTEGER NOT NULL REFERENCES teams(id),
  group_advance_prob REAL NOT NULL,
  round_of_32_prob REAL NOT NULL,
  round_of_16_prob REAL NOT NULL,
  quarterfinal_prob REAL NOT NULL,
  semifinal_prob REAL NOT NULL,
  final_prob REAL NOT NULL,
  champion_prob REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tournament_snapshots_created ON tournament_snapshots(created_at);

CREATE TABLE IF NOT EXISTS golden_boot_snapshots (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL,
  player_id INTEGER NOT NULL REFERENCES players(id),
  expected_goals REAL NOT NULL,
  win_prob REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_golden_boot_created ON golden_boot_snapshots(created_at);

CREATE TABLE IF NOT EXISTS api_cache (
  cache_key TEXT PRIMARY KEY,
  response TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);
`;
