/**
 * Combina los puntos del ranking FIFA con el valor de mercado de la
 * plantilla (Transfermarkt) en una unica "fuerza" por equipo, en la misma
 * escala que los puntos FIFA, para usar como entrada de lib/model/lambda.ts.
 */

export interface TeamRatingInput {
  /** Puntos del ranking FIFA/Coca-Cola (ver lib/data/teams-2026.ts). */
  fifaPoints: number;
  /** Valor de mercado de la plantilla en millones de euros (Transfermarkt), si se conoce. */
  marketValue?: number | null;
}

/** Peso del ranking FIFA en la fuerza combinada. */
const FIFA_WEIGHT = 0.8;

/** Peso del valor de mercado en la fuerza combinada. */
const MARKET_WEIGHT = 0.2;

function minMax(values: number[]): { min: number; max: number } {
  return { min: Math.min(...values), max: Math.max(...values) };
}

/**
 * Calcula la fuerza combinada de cada equipo: normaliza los puntos FIFA y el
 * valor de mercado a [0, 1] sobre el conjunto recibido, los mezcla
 * (80% FIFA / 20% valor de mercado) y reescala el resultado de vuelta al
 * rango de puntos FIFA, para que siga siendo compatible con
 * lib/model/lambda.ts (ELO_DIVISOR, etc).
 *
 * Los equipos sin valor de mercado conservan exactamente sus puntos FIFA: al
 * no penalizarlos por el dato faltante, normFifa * rangoFifa + minFifa
 * vuelve a dar fifaPoints.
 *
 * Devuelve un array alineado por indice con `teams`.
 */
export function computeStrengthRatings(teams: TeamRatingInput[]): number[] {
  const fifa = minMax(teams.map((t) => t.fifaPoints));
  const fifaRange = fifa.max - fifa.min;

  const marketValues = teams
    .map((t) => t.marketValue)
    .filter((v): v is number => v != null);
  const market = minMax(marketValues);
  const marketRange = market.max - market.min;

  return teams.map((team) => {
    if (team.marketValue == null) return team.fifaPoints;

    const normFifa = (team.fifaPoints - fifa.min) / fifaRange;
    const normMarket = (team.marketValue - market.min) / marketRange;
    const combined = FIFA_WEIGHT * normFifa + MARKET_WEIGHT * normMarket;

    return fifa.min + combined * fifaRange;
  });
}
