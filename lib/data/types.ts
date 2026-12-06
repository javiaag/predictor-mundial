export type Confederation =
  | "CONCACAF"
  | "CAF"
  | "AFC"
  | "CONMEBOL"
  | "UEFA"
  | "OFC";

export interface Team {
  id: number;
  name: string;
  code: string;
  confederation: Confederation;
  groupName: string;
  fifaRank: number | null;
  isHost: boolean;
  apiFootballId: number | null;
  attackRating: number | null;
  defenseRating: number | null;
  formRating: number | null;
  updatedAt: string | null;
}

export type FixtureStage =
  | "group"
  | "round_of_32"
  | "round_of_16"
  | "quarterfinal"
  | "semifinal"
  | "third_place"
  | "final";

export type FixtureStatus = "scheduled" | "live" | "finished";

export interface Fixture {
  id: number;
  apiFootballId: number | null;
  stage: FixtureStage;
  groupName: string | null;
  matchday: number | null;
  homeTeamId: number;
  awayTeamId: number;
  venue: string | null;
  kickoffAt: string | null;
  status: FixtureStatus;
  homeGoals: number | null;
  awayGoals: number | null;
  updatedAt: string | null;
}

export interface Player {
  id: number;
  teamId: number;
  name: string;
  position: string | null;
  apiFootballId: number | null;
  goalsPer90: number | null;
  minutesPlayed: number | null;
  goalsTotal: number | null;
  updatedAt: string | null;
}

export interface MatchStats {
  id: number;
  fixtureId: number;
  teamId: number;
  corners: number | null;
  shotsTotal: number | null;
  shotsOnTarget: number | null;
  possession: number | null;
  fouls: number | null;
  yellowCards: number | null;
  redCards: number | null;
}

export interface TournamentSnapshot {
  teamId: number;
  createdAt: string;
  groupAdvanceProb: number;
  round32Prob: number;
  round16Prob: number;
  quarterfinalProb: number;
  semifinalProb: number;
  finalProb: number;
  championProb: number;
}

export interface GoldenBootSnapshot {
  playerId: number;
  playerName: string;
  teamId: number;
  createdAt: string;
  expectedGoals: number;
  winProb: number;
}
