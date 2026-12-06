import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getFixtureById,
  getLatestPredictionByFixture,
  getTeamById,
} from "@/lib/db/static-repository";
import { SectionHeading } from "@/components/section-heading";
import { ProbabilityBar } from "@/components/probability-bar";
import { StatValue } from "@/components/stat-value";
import { ScorelineGrid } from "@/components/scoreline-grid";
import { FadeIn } from "@/components/fade-in";
import { FixtureStatusBadge } from "@/components/fixture-status-badge";
import {
  formatDateTime,
  formatDecimal,
  formatFixtureStage,
  formatPercent,
} from "@/lib/ui/format";

export const dynamic = "force-dynamic";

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
  const topScoreline = prediction?.topScorelines?.[0];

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
            {fixture.matchday ? ` - Jornada ${fixture.matchday}` : ""}
            {fixture.kickoffAt
              ? ` · ${formatDateTime(fixture.kickoffAt)} (hora espanola)`
              : ""}
          </p>
          <h1 className="mt-3 text-3xl font-bold uppercase leading-tight tracking-tight sm:text-5xl">
            {home.name} <span className="text-muted-foreground">vs</span>{" "}
            {away.name}
          </h1>
          {isFinished && (
            <p className="mt-3 font-data text-sm text-foreground sm:text-base">
              {topScoreline && (
                <span className="text-muted-foreground">
                  Prediccion: {topScoreline.home}-{topScoreline.away} ·{" "}
                </span>
              )}
              Resultado: {fixture.homeGoals}-{fixture.awayGoals}
            </p>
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
        <p className="mt-10 text-sm text-muted-foreground">
          Todavia no hay prediccion para este partido. Corre pnpm cron:run
          para generarla.
        </p>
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
                />
                <ProbabilityBar
                  label="Empate"
                  value={prediction.outcome.draw}
                  tone="muted"
                />
                <ProbabilityBar
                  label="Gana visitante"
                  sublabel={away.name}
                  value={prediction.outcome.awayWin}
                  tone="info"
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
                  label="Mas de 1.5"
                  value={prediction.overUnder.line15.over}
                />
                <ProbabilityBar
                  label="Mas de 2.5"
                  value={prediction.overUnder.line25.over}
                  tone="info"
                />
                <ProbabilityBar
                  label="Mas de 3.5"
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
                <ScorelineGrid scorelines={prediction.topScorelines} />
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.25}>
            <section>
              <SectionHeading index="05" title="Porteria en cero" />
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
                  label={`Mas de ${prediction.cards.overUnder.line}`}
                  value={prediction.cards.overUnder.over}
                />
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.35}>
            <section>
              <SectionHeading index="07" title="Corners" />
              <div className="mt-6 flex flex-wrap gap-8">
                <StatValue
                  value={formatDecimal(prediction.corners.expectedTotalCorners, 1)}
                  label="Corners totales esperados"
                  accent
                />
              </div>
              <div className="mt-6 flex flex-col gap-3">
                <ProbabilityBar
                  label={`Mas de ${prediction.corners.line}`}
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

          <p className="font-data text-[10px] uppercase tracking-widest text-muted-foreground">
            Calculado: {formatDateTime(prediction.createdAt)} (hora espanola)
          </p>
        </div>
      )}
    </main>
  );
}
