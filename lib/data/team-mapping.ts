/**
 * Mapeo de las 48 selecciones del seed (lib/data/teams-2026.ts) a su id real
 * en API-Football, descubierto con GET /leagues?id=1 y
 * GET /teams?league=1&season=2026 (ver scripts/discover-team-ids.ts). La
 * Copa del Mundo 2026 es league id 1, season 2026 en API-Football.
 *
 * Clave: code de Team2026Seed. Valor: team.id de API-Football.
 */

export const WORLD_CUP_LEAGUE_ID = 1;
export const WORLD_CUP_SEASON = 2026;

export const API_FOOTBALL_TEAM_IDS: Record<string, number> = {
  // Grupo A
  MEX: 16,
  RSA: 1531,
  KOR: 17,
  CZE: 770,

  // Grupo B
  CAN: 5529,
  BIH: 1113,
  QAT: 1569,
  SUI: 15,

  // Grupo C
  BRA: 6,
  MAR: 31,
  HAI: 2386,
  SCO: 1108,

  // Grupo D
  USA: 2384,
  PAR: 2380,
  AUS: 20,
  TUR: 777,

  // Grupo E
  GER: 25,
  CUW: 5530,
  CIV: 1501,
  ECU: 2382,

  // Grupo F
  NED: 1118,
  JPN: 12,
  SWE: 5,
  TUN: 28,

  // Grupo G
  BEL: 1,
  EGY: 32,
  IRN: 22,
  NZL: 4673,

  // Grupo H
  ESP: 9,
  CPV: 1533,
  KSA: 23,
  URU: 7,

  // Grupo I
  FRA: 2,
  SEN: 13,
  IRQ: 1567,
  NOR: 1090,

  // Grupo J
  ARG: 26,
  ALG: 1532,
  AUT: 775,
  JOR: 1548,

  // Grupo K
  POR: 27,
  COD: 1508,
  UZB: 1568,
  COL: 8,

  // Grupo L
  ENG: 10,
  CRO: 3,
  GHA: 1504,
  PAN: 11,
};
