export interface PlayerGoalInput {
  playerId: number;
  name: string;
  /** Goles por 90 minutos, historico (lo rellena el cron desde API-Football). */
  goalsPer90: number;
}

export interface PlayerScorerProjection {
  playerId: number;
  name: string;
  /** Probabilidad de marcar al menos un gol en el partido. */
  probAnytimeScorer: number;
  /** Probabilidad de ser el primer goleador del partido. */
  probFirstScorer: number;
}

/**
 * Reparte el lambda de goles del equipo entre sus jugadores segun su
 * promedio historico de goles por 90 minutos, y deriva probabilidad de
 * "marca en cualquier momento" (Poisson) y "primer goleador" (a partir de
 * que equipo anota primero, modelado como una carrera de procesos Poisson).
 */
export function projectScorers(
  teamLambda: number,
  opponentLambda: number,
  players: PlayerGoalInput[]
): PlayerScorerProjection[] {
  const totalGoalsPer90 = players.reduce((sum, p) => sum + p.goalsPer90, 0);
  if (totalGoalsPer90 <= 0) return [];

  const totalLambda = teamLambda + opponentLambda;
  const teamScoresFirstProb = totalLambda > 0 ? teamLambda / totalLambda : 0.5;

  return players.map((p) => {
    const share = p.goalsPer90 / totalGoalsPer90;
    const playerLambda = teamLambda * share;
    return {
      playerId: p.playerId,
      name: p.name,
      probAnytimeScorer: 1 - Math.exp(-playerLambda),
      probFirstScorer: teamScoresFirstProb * share,
    };
  });
}
