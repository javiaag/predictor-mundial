import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllFixtures,
  getFixtureById,
  getLatestPredictionByFixture,
  getTeamById,
} from "@/lib/db/static-repository";
import type { Fixture, Team } from "@/lib/data/types";
import { SectionHeading } from "@/components/section-heading";
import { ProbabilityBar } from "@/components/probability-bar";
import { StatValue } from "@/components/stat-value";
import { ScorelineGrid } from "@/components/scoreline-grid";
import { FadeIn } from "@/components/fade-in";
import { FixtureStatusBadge } from "@/components/fixture-status-badge";
import { VerdictBadge } from "@/components/verdict-badge";
import { evaluateMatch, OUTCOME_LABELS } from "@/lib/evaluation/match";
import {
  formatDateTime,
  formatDecimal,
  formatFixtureStage,
  formatPercent,
} from "@/lib/ui/format";

export const dynamicParams = false;

export async function generateStaticParams() {
  const fixtures = await getAllFixtures();
  return fixtures.map((f) => ({ id: String(f.id) }));
}

/** Goles reales del partido, por equipo y en orden de minuto. */
function MatchGoals({ fixture, home, away }: { fixture: Fixture; home: Team; away: Team }) {
  const goals = fixture.result?.goals ?? [];
  // "45+3" va despues de "45" y antes de "46".
  const minuteValue = (m: string) => {
    const [base, added = "0"] = m.split("+");
    return Number(base) + Number(added) / 100;
  };
  const sorted = [...goals].sort((a, b) => minuteValue(a.minute) - minuteValue(b.minute));

  return (
    <div className="mt-6 grid gap-6 sm:grid-cols-2">
      {[home, away].map((team) => {
        const teamGoals = sorted.filter((g) => g.teamId === team.id);
        return (
          <div key={team.id} className="flex flex-col gap-2">
            <p className="font-data text-xs uppercase tracking-widest text-muted-foreground">
              {team.name}
            </p>
            {teamGoals.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin goles</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {teamGoals.map((g, i) => (
                  <li key={`${g.name}-${g.minute}-${i}`} className="flex gap-3 text-sm">
                    <span className="font-data w-12 shrink-0 text-primary">{g.minute}&apos;</span>
                    <span>
                      {g.name}
                      {g.penalty && <span className="text-muted-foreground"> (pen.)</span>}
                      {g.ownGoal && <span className="text-muted-foreground"> (p.p.)</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Etiqueta del resultado real con el detalle de prorroga y penaltis. */
function resultLabel(fixture: Fixture): string {
  const r = fixture.result;
  if (!r || r.decidedBy === "regular") return "Resultado real";
  const at90 = `90 min: ${r.regularTime.home}-${r.regularTime.away}`;
  if (r.decidedBy === "penalties" && r.penalties) {
    return `Resultado real · ${at90} · Penaltis: ${r.penalties.home}-${r.penalties.away}`;
  }
  return `Resultado real tras prórroga · ${at90}`;
}

export default async function PartidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const fixture = await getFixtureById(Number(id));
  if (!fixture) notFound();

  const home = await getTeamById(fixture.homeTeamId);
  const away = await getTeamById(fixture.awayTeamId);
  if (!home || !away) notFound();

  const prediction = await getLatestPredictionByFixture(fixture.id);
  const isFinished =
    fixture.status === "finished" &&
    fixture.homeGoals !== null &&
    fixture.awayGoals !== null;
  const evaluation = evaluateMatch(fixture, prediction);
  const actual = evaluation?.actualOutcome;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <FadeIn>
        <div className="border-b border-border pb-6">
          <div className="flex flex-wrap items-center gap-3">
            {fixture.groupName && (
              <Link
                href={`/grupos/${fixture.groupName.toLowerCase()}`}
                className="font-data text-xs uppercase tracking-[0.3em] text-primary hover:underline"
              >
                Grupo {fixture.groupName}
              </Link>
            )}
            <FixtureStatusBadge status={fixture.status} />
          </div>
          <p className="mt-1 font-data text-xs uppercase tracking-widest text-muted-foreground">
            {formatFixtureStage(fixture.stage)}
            {fixture.matchday ? ` · Jornada ${fixture.matchday}` : ""}
            {fixture.kickoffAt
              ? ` · ${formatDateTime(fixture.kickoffAt)} (hora española)`
              : ""}
            {fixture.venue ? ` · ${fixture.venue}` : ""}
          </p>
          <h1 className="mt-3 text-3xl font-bold uppercase leading-tight tracking-tight sm:text-5xl">
            {home.name} <span className="text-muted-foreground">vs</span>{" "}
            {away.name}
          </h1>

          {isFinished && (
            <div className="mt-6 border border-border bg-card p-5">
              <div className="flex flex-wrap items-end gap-8">
                {evaluation && (
                  <StatValue
                    value={`${evaluation.predictedScoreline.home}-${evaluation.predictedScoreline.away}`}
                    label="Predicción previa (marcador más probable)"
                  />
                )}
                <StatValue
                  value={`${fixture.homeGoals}-${fixture.awayGoals}`}
                  label={resultLabel(fixture)}
                  accent
                />
              </div>
              {evaluation ? (
                <>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <VerdictBadge
                      hit={evaluation.outcomeHit}
                      label={`1X2 · Predijo ${OUTCOME_LABELS[evaluation.predictedOutcome]}`}
                    />
                    <VerdictBadge
                      hit={evaluation.exactHit}
                      label={
                        evaluation.actualScorelineRank
                          ? `Marcador · El real era su opción n.º ${evaluation.actualScorelineRank}`
                          : "Marcador · El real no estaba en su top 5"
                      }
                    />
                  </div>
                  <p className="mt-4 text-xs text-muted-foreground sm:text-sm">
                    El modelo dio un{" "}
                    <span className="font-data text-foreground">
                      {formatPercent(evaluation.probOfActualOutcome)}
                    </span>{" "}
                    de probabilidad a lo que ocurrió ({OUTCOME_LABELS[evaluation.actualOutcome]}).
                  </p>
                </>
              ) : (
                <p className="mt-4 text-xs text-muted-foreground sm:text-sm">
                  Sin predicción guardada: las predicciones se generaron antes del
                  torneo, cuando aún no se conocían los cruces de eliminatorias.
                </p>
              )}
            </div>
          )}

          {prediction && (
            <div className="mt-6 flex flex-wrap gap-8">
              <StatValue
                value={formatDecimal(prediction.lambdaHome, 2)}
                label={`xG ${home.name}`}
                accent
              />
              <StatValue
                value={formatDecimal(prediction.lambdaAway, 2)}
                label={`xG ${away.name}`}
                accent
              />
            </div>
          )}
        </div>
      </FadeIn>

      {!prediction ? (
        isFinished && (
          <div className="mt-10 pb-16">
            <SectionHeading index="01" title="Goles del partido" />
            <MatchGoals fixture={fixture} home={home} away={away} />
          </div>
        )
      ) : (
        <div className="mt-10 flex flex-col gap-12 pb-16">
          <FadeIn delay={0.05}>
            <section>
              <SectionHeading index="01" title="Resultado" />
              <div className="mt-6 flex flex-col gap-3">
                <ProbabilityBar
                  label="Gana local"
                  sublabel={home.name}
                  value={prediction.outcome.homeWin}
                  highlight={actual === "home"}
                />
                <ProbabilityBar
                  label="Empate"
                  value={prediction.outcome.draw}
                  tone="muted"
                  highlight={actual === "draw"}
                />
                <ProbabilityBar
                  label="Gana visitante"
                  sublabel={away.name}
                  value={prediction.outcome.awayWin}
                  tone="info"
                  highlight={actual === "away"}
                />
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.1}>
            <section>
              <SectionHeading index="02" title="Doble oportunidad" />
              <div className="mt-6 flex flex-col gap-3">
                <ProbabilityBar
                  label="1X"
                  sublabel={`${home.name} o empate`}
                  value={prediction.doubleChance.homeOrDraw}
                />
                <ProbabilityBar
                  label="12"
                  sublabel="Cualquiera gana"
                  value={prediction.doubleChance.homeOrAway}
                  tone="info"
                />
                <ProbabilityBar
                  label="X2"
                  sublabel={`Empate o ${away.name}`}
                  value={prediction.doubleChance.drawOrAway}
                  tone="warning"
                />
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.15}>
            <section>
              <SectionHeading index="03" title="Goles" />
              <div className="mt-6 flex flex-col gap-3">
                <ProbabilityBar
                  label="Más de 1.5"
                  value={prediction.overUnder.line15.over}
                />
                <ProbabilityBar
                  label="Más de 2.5"
                  value={prediction.overUnder.line25.over}
                  tone="info"
                />
                <ProbabilityBar
                  label="Más de 3.5"
                  value={prediction.overUnder.line35.over}
                  tone="warning"
                />
                <ProbabilityBar
                  label="Ambos anotan"
                  value={prediction.btts.yes}
                  tone="primary"
                />
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.2}>
            <section>
              <SectionHeading
                index="04"
                title="Marcadores probables"
                description="Top 5"
              />
              <div className="mt-6">
                <ScorelineGrid
                  scorelines={prediction.topScorelines}
                  actual={evaluation?.actualScoreline}
                />
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.25}>
            <section>
              <SectionHeading index="05" title="Portería a cero" />
              <div className="mt-6 flex flex-col gap-3">
                <ProbabilityBar
                  label="Local no recibe"
                  sublabel={home.name}
                  value={prediction.cleanSheet.home}
                />
                <ProbabilityBar
                  label="Visitante no recibe"
                  sublabel={away.name}
                  value={prediction.cleanSheet.away}
                  tone="info"
                />
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.3}>
            <section>
              <SectionHeading index="06" title="Tarjetas" />
              <div className="mt-6 flex flex-wrap gap-8">
                <StatValue
                  value={formatDecimal(prediction.cards.expectedTotalCards, 1)}
                  label="Tarjetas totales esperadas"
                  accent
                />
                <StatValue
                  value={formatDecimal(prediction.cards.expectedYellowCards, 1)}
                  label="Amarillas esperadas"
                />
                <StatValue
                  value={formatPercent(prediction.cards.redCardProb)}
                  label="Prob. tarjeta roja"
                />
              </div>
              <div className="mt-6 flex flex-col gap-3">
                <ProbabilityBar
                  label={`Más de ${prediction.cards.overUnder.line}`}
                  value={prediction.cards.overUnder.over}
                />
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.35}>
            <section>
              <SectionHeading index="07" title="Córners" />
              <div className="mt-6 flex flex-wrap gap-8">
                <StatValue
                  value={formatDecimal(prediction.corners.expectedTotalCorners, 1)}
                  label="Córners totales esperados"
                  accent
                />
              </div>
              <div className="mt-6 flex flex-col gap-3">
                <ProbabilityBar
                  label={`Más de ${prediction.corners.line}`}
                  value={prediction.corners.over}
                  tone="info"
                />
              </div>
            </section>
          </FadeIn>

          {(prediction.scorers.home.length > 0 ||
            prediction.scorers.away.length > 0) && (
            <FadeIn delay={0.4}>
              <section>
                <SectionHeading index="08" title="Goleadores" />
                <div className="mt-6 grid gap-8 sm:grid-cols-2">
                  <div className="flex flex-col gap-3">
                    <p className="font-data text-xs uppercase tracking-widest text-muted-foreground">
                      {home.name}
                    </p>
                    {prediction.scorers.home.map((s) => (
                      <ProbabilityBar
                        key={s.playerId}
                        label={s.name}
                        value={s.probAnytimeScorer}
                      />
                    ))}
                  </div>
                  <div className="flex flex-col gap-3">
                    <p className="font-data text-xs uppercase tracking-widest text-muted-foreground">
                      {away.name}
                    </p>
                    {prediction.scorers.away.map((s) => (
                      <ProbabilityBar
                        key={s.playerId}
                        label={s.name}
                        value={s.probAnytimeScorer}
                        tone="info"
                      />
                    ))}
                  </div>
                </div>
              </section>
            </FadeIn>
          )}

          {isFinished && (
            <FadeIn delay={0.45}>
              <section>
                <SectionHeading
                  index={
                    prediction.scorers.home.length > 0 || prediction.scorers.away.length > 0
                      ? "09"
                      : "08"
                  }
                  title="Goles reales"
                />
                <MatchGoals fixture={fixture} home={home} away={away} />
              </section>
            </FadeIn>
          )}

          <p className="font-data text-[10px] uppercase tracking-widest text-muted-foreground">
            Predicción guardada: {formatDateTime(prediction.createdAt)} (hora
            española), antes del inicio del partido
          </p>
        </div>
      )}
    </main>
  );
}
