import type { Fixture } from "@/lib/data/types";

/** Convierte una probabilidad [0, 1] en un string "12.3%" o "12%". */
export function formatPercent(value: number, fractionDigits = 1): string {
  return `${(value * 100).toFixed(fractionDigits)}%`;
}

/** Formatea un valor decimal (goles, corners, tarjetas esperadas). */
export function formatDecimal(value: number, fractionDigits = 2): string {
  return value.toFixed(fractionDigits);
}

const DATE_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Madrid",
});

/** Formatea un timestamp ISO en hora espanola (Europe/Madrid), ej. "11 jun 2026, 21:00" */
export function formatDateTime(iso: string): string {
  return DATE_FORMATTER.format(new Date(iso));
}

const FIXTURE_STAGE_LABELS: Record<string, string> = {
  group: "Fase de grupos",
  round_of_32: "Dieciseisavos de final",
  round_of_16: "Octavos de final",
  quarterfinal: "Cuartos de final",
  semifinal: "Semifinal",
  third_place: "Tercer puesto",
  final: "Final",
};

export function formatFixtureStage(stage: string): string {
  return FIXTURE_STAGE_LABELS[stage] ?? stage;
}

/**
 * Marcador final con el detalle de la eliminatoria, ej. "1-0 (prorroga)" o
 * "1-1 (3-4 pen.)". homeGoals/awayGoals ya incluyen la prorroga.
 */
export function formatFinalScore(fixture: Fixture): string {
  if (fixture.homeGoals === null || fixture.awayGoals === null) return "N/D";
  const score = `${fixture.homeGoals}-${fixture.awayGoals}`;
  const result = fixture.result;
  if (result?.decidedBy === "penalties" && result.penalties) {
    return `${score} (${result.penalties.home}-${result.penalties.away} pen.)`;
  }
  if (result?.decidedBy === "extra_time") return `${score} (prórroga)`;
  return score;
}
