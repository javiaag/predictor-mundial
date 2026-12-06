/**
 * Convierte la fuerza de un equipo (ranking FIFA + datos historicos opcionales
 * que rellena el cron) en goles esperados (lambda) para un cruce concreto.
 */

export interface TeamStrengthInput {
  /** Posicion en el ranking FIFA (1 = mejor). Solo se usa para sembrar el cuadro de eliminacion directa. */
  fifaRank: number;
  /**
   * Fuerza del equipo en una escala tipo Elo (~1380-1880 en este Mundial):
   * mezcla de puntos FIFA/Coca-Cola y valor de mercado de la plantilla
   * (lib/model/strength.ts). Es la base estable que determina la fuerza
   * relativa de cada equipo para calcular los lambdas.
   */
  strengthRating: number;
  /**
   * Goles a favor por partido normalizados (1 = promedio), derivados de los
   * ultimos partidos del equipo (amistosos, clasificatorios). Se usa solo
   * como ajuste suave sobre el lambda base, ver MAX_FORM_ADJUSTMENT.
   */
  attackRating?: number | null;
  /** Goles en contra por partido normalizados (1 = promedio), mismo origen y uso que attackRating. */
  defenseRating?: number | null;
  /** Forma reciente en rango [-1, 1], mismo origen y uso que attackRating. */
  formRating?: number | null;
  isHost?: boolean;
}

export interface LambdaResult {
  lambdaHome: number;
  lambdaAway: number;
}

/** Promedio historico de goles por equipo en partidos de Mundial. */
const BASE_GOALS = 1.35;

/**
 * Divisor estilo Elo: una diferencia de fuerza (strengthRating) de este
 * tamano equivale a una "probabilidad de victoria esperada" de ~64%
 * (formula clasica de Elo para ajedrez: 10^(diff/400)).
 */
const ELO_DIVISOR = 400;

/**
 * Cuanto se traslada esa probabilidad esperada al ratio de goles
 * (lambdaHome / lambdaAway). 1 = mismo ratio que los "odds" de Elo; valores
 * menores lo suavizan, porque el futbol tiene mucha mas varianza que el
 * ajedrez (un favorito claro puede perder igual por la aleatoriedad del
 * marcador).
 */
const GOAL_RATIO_EXPONENT = 0.3;

/** Multiplicador de ventaja para una sede anfitriona (MEX/USA/CAN). */
const HOST_ADVANTAGE = 1.04;

/**
 * Tope del ajuste por forma reciente sobre el lambda de la fuerza base
 * (ranking FIFA 80% + valor de mercado 20%, ver lib/model/strength.ts). La
 * forma reciente sale de amistosos y clasificatorios, una senal ruidosa, asi
 * que se limita a +/-15% para que module el lambda base sin desplazar el
 * orden que marca esa fuerza base.
 */
const MAX_FORM_ADJUSTMENT = 0.15;

const MIN_LAMBDA = 0.2;
const MAX_LAMBDA = 5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Ratio lambdaHome/lambdaAway segun la diferencia de fuerza entre dos
 * equipos, con un enfoque tipo Elo: primero se calcula la "probabilidad de
 * victoria esperada" de Elo y luego se convierte en un ratio de goles.
 */
function strengthRatio(ratingHome: number, ratingAway: number): number {
  const expectedHome =
    1 / (1 + 10 ** ((ratingAway - ratingHome) / ELO_DIVISOR));
  const odds = expectedHome / (1 - expectedHome);
  return odds ** GOAL_RATIO_EXPONENT;
}

/**
 * Combina el ataque reciente propio, la defensa reciente del rival y la
 * forma reciente propia en un unico ajuste acotado a
 * +/-MAX_FORM_ADJUSTMENT. Promediar varias senales y acotar el resultado
 * evita que un dato puntual extremo (p.ej. una goleada en un amistoso)
 * domine el lambda final.
 */
function recentFormAdjustment(
  own: TeamStrengthInput,
  opponent: TeamStrengthInput
): number {
  const signals: number[] = [];
  if (own.attackRating != null) signals.push(own.attackRating - 1);
  if (opponent.defenseRating != null) signals.push(opponent.defenseRating - 1);
  if (own.formRating != null) signals.push(own.formRating);

  if (signals.length === 0) return 0;

  const average = signals.reduce((sum, signal) => sum + signal, 0) / signals.length;
  return clamp(average, -MAX_FORM_ADJUSTMENT, MAX_FORM_ADJUSTMENT);
}

export function computeLambdas(
  home: TeamStrengthInput,
  away: TeamStrengthInput
): LambdaResult {
  const ratio = strengthRatio(home.strengthRating, away.strengthRating);

  let lambdaHome = BASE_GOALS * ratio;
  let lambdaAway = BASE_GOALS / ratio;

  lambdaHome *= 1 + recentFormAdjustment(home, away);
  lambdaAway *= 1 + recentFormAdjustment(away, home);

  if (home.isHost) lambdaHome *= HOST_ADVANTAGE;
  if (away.isHost) lambdaAway *= HOST_ADVANTAGE;

  return {
    lambdaHome: clamp(lambdaHome, MIN_LAMBDA, MAX_LAMBDA),
    lambdaAway: clamp(lambdaAway, MIN_LAMBDA, MAX_LAMBDA),
  };
}
