import type { Metadata } from "next";
import Link from "next/link";
import {
  getAllFixtures,
  getAllTeams,
  getLatestPredictions,
  getLatestTournamentSnapshots,
} from "@/lib/db/static-repository";
import { evaluateAll, summarize } from "@/lib/evaluation/balance";
import { OUTCOME_LABELS, probOf, type Outcome } from "@/lib/evaluation/match";
import {
  STAGE_LABELS,
  actualStageByTeam,
  buildProjections,
} from "@/lib/evaluation/projection";
import type { Team } from "@/lib/data/types";
import { SectionHeading } from "@/components/section-heading";
import { StatValue } from "@/components/stat-value";
import { ProbabilityBar } from "@/components/probability-bar";
import { FadeIn } from "@/components/fade-in";
import { CalibrationChart } from "@/components/calibration-chart";
import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/ui/format";

export const metadata: Metadata = {
  title: "Balance del modelo | Predictor Mundial 2026",
  description:
    "Cuánto acertó el modelo en el Mundial 2026: resultado 1X2, marcador exacto, Brier score frente a dos referencias simples y calibración.",
};

function formatBrier(value: number): string {
  return value.toFixed(3);
}

/** "la victoria local", "el empate"... */
function withArticle(outcome: Outcome): string {
  return `${outcome === "draw" ? "el" : "la"} ${OUTCOME_LABELS[outcome]}`;
}

export default async function BalancePage() {
  const [teams, fixtures, predictions, snapshots] = await Promise.all([
    getAllTeams(),
    getAllFixtures(),
    getLatestPredictions(),
    getLatestTournamentSnapshots(),
  ]);
  const teamsById = new Map(teams.map((t) => [t.id, t]));
  const predictionsByFixture = new Map(predictions.map((p) => [p.fixtureId, p]));
  const summary = summarize(evaluateAll(fixtures, predictionsByFixture, teamsById));
  const { total } = summary;

  const modelDrawPicks = summary.matches.filter(
    (m) => m.evaluation.predictedOutcome === "draw"
  ).length;

  // Aciertos de marcador exacto que el propio modelo esperaba (suma de la
  // probabilidad de su marcador favorito en cada partido).
  const expectedExact = summary.matches.reduce(
    (sum, m) => sum + m.evaluation.predictedScoreline.prob,
    0
  );
  const beatsBoth =
    summary.brier.model < summary.brier.fifa && summary.brier.model < summary.brier.uniform;
  const hitsGap = summary.outcomeHits - summary.fifaHits;

  // Ejemplo real de "1X2 fallado, marcador exacto acertado".
  const splitExample = summary.matches.find(
    (m) => m.evaluation.exactHit && !m.evaluation.outcomeHit
  );

  // Campeon y finalistas: proyeccion previa frente a la realidad.
  const projections = buildProjections(
    snapshots,
    actualStageByTeam(
      fixtures,
      teams.map((t) => t.id)
    )
  );
  const modelRank = new Map(projections.map((p, i) => [p.teamId, i + 1]));
  const projectedChampion = projections[0];
  const realChampion = projections.find((p) => p.actualStage === "champion");
  const realFinalist = projections.find((p) => p.actualStage === "final");

  const brierRows = [
    { label: "Modelo", sublabel: "Poisson + Monte Carlo", value: summary.brier.model, primary: true },
    { label: "Referencia 33 %", sublabel: "Un tercio a cada resultado", value: summary.brier.uniform, primary: false },
    { label: "Referencia FIFA", sublabel: "100 % al mejor del ranking", value: summary.brier.fifa, primary: false },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <FadeIn>
        <section className="border-b border-border pb-10">
          <p className="font-data text-xs uppercase tracking-[0.4em] text-primary">
            Mundial 2026 // Balance del modelo
          </p>
          <h1 className="mt-4 text-4xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl">
            ¿Cuánto acertó la IA?
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Las predicciones se guardaron antes de cada partido y no se tocaron
            después. Aquí se comparan con lo que pasó en el campo.
          </p>

          <div className="mt-6 max-w-3xl border-l-2 border-primary bg-card px-4 py-3 text-sm">
            <p className="font-semibold">
              El balance usa solo los {total} partidos de la fase de grupos.
            </p>
            <p className="mt-1 text-muted-foreground">
              Son los únicos con una predicción guardada antes del pitido inicial.
              De las eliminatorias no se conservó ninguna, así que no se evalúan.
              Todo se mide con el marcador al final de los 90 minutos.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-6 border border-border bg-card p-6">
            <StatValue
              value={formatPercent(summary.outcomeHits / total)}
              label={`Acierto 1X2 (${summary.outcomeHits} de ${total})`}
              accent
            />
            <StatValue
              value={`${summary.exactHits} de ${total}`}
              label="Marcadores exactos acertados"
            />
            <StatValue
              value={formatBrier(summary.brier.model)}
              label={`Brier score (FIFA: ${formatBrier(summary.brier.fifa)})`}
            />
          </div>
        </section>
      </FadeIn>

      <FadeIn delay={0.1}>
        <section className="mt-12">
          <SectionHeading index="01" title="Resultado 1X2" description="¿Quién gana o si hay empate?" />
          <div className="mt-6 grid gap-8 lg:grid-cols-[3fr_2fr]">
            <div className="flex flex-col gap-3">
              <ProbabilityBar
                label="Modelo"
                sublabel={`${summary.outcomeHits} de ${total}`}
                value={summary.outcomeHits / total}
                tone="primary"
              />
              <ProbabilityBar
                label="Ref. FIFA"
                sublabel={`${summary.fifaHits} de ${total}`}
                value={summary.fifaHits / total}
                tone="muted"
              />
              <ProbabilityBar
                label="Al azar"
                sublabel="1 de cada 3"
                value={1 / 3}
                tone="muted"
              />
            </div>
            <Explainer title="Qué significa">
              <p>
                Para cada partido se toma el resultado que el modelo veía más
                probable (gana el local, empate o gana el visitante) y se mira si
                ocurrió. Eligiendo al azar se acertaría uno de cada tres.
              </p>
              <p>
                La referencia FIFA elige siempre al equipo mejor clasificado en el
                ranking. Acertó {summary.fifaHits}, frente a los{" "}
                {summary.outcomeHits} del modelo
                {Math.abs(hitsGap) <= 3
                  ? ": en aciertos puros, quedan casi empatados."
                  : "."}
              </p>
              {modelDrawPicks === 0 && (
                <p>
                  Ni el modelo ni la referencia FIFA eligieron nunca el empate como
                  resultado más probable, y hubo {summary.drawsActual} empates
                  ({formatPercent(summary.drawsActual / total, 0)} de los partidos).
                  Esos partidos los fallan los dos.
                </p>
              )}
            </Explainer>
          </div>
        </section>
      </FadeIn>

      <FadeIn delay={0.1}>
        <section className="mt-12">
          <SectionHeading index="02" title="Marcador exacto" description="El resultado más difícil de clavar" />
          <div className="mt-6 grid gap-8 lg:grid-cols-[3fr_2fr]">
            <div className="flex flex-col gap-3">
              <ProbabilityBar
                label="Exacto"
                sublabel={`${summary.exactHits} de ${total}`}
                value={summary.exactHits / total}
                tone="primary"
              />
              <ProbabilityBar
                label="En su top 5"
                sublabel={`${summary.top5Hits} de ${total}`}
                value={summary.top5Hits / total}
                tone="muted"
              />
            </div>
            <Explainer title="Qué significa">
              <p>
                &quot;Exacto&quot; cuenta los partidos en los que el marcador más
                probable para el modelo fue justo el que se dio. Ese marcador
                favorito rara vez pasa del 15 % de probabilidad: sumándolas, el
                propio modelo esperaba acertar unos {Math.round(expectedExact)} de{" "}
                {total}, y acertó {summary.exactHits}.
              </p>
              <p>
                &quot;En su top 5&quot; cuenta los partidos en los que el marcador
                real estaba entre los cinco que el modelo veía más probables.
              </p>
            </Explainer>
          </div>

          {splitExample && (
            <SplitExample
              example={splitExample}
              teamsById={teamsById}
            />
          )}
        </section>
      </FadeIn>

      <FadeIn delay={0.1}>
        <section className="mt-12">
          <SectionHeading index="03" title="Brier score" description="Cuanto más bajo, mejor" />
          <div className="mt-6 grid gap-8 lg:grid-cols-[3fr_2fr]">
            <div className="flex flex-col gap-4">
              {brierRows.map((row) => (
                <div key={row.label} className="flex items-center gap-3">
                  <div className="w-28 shrink-0 sm:w-40">
                    <p
                      className={cn(
                        "truncate text-xs uppercase tracking-wider sm:text-sm",
                        row.primary ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {row.label}
                    </p>
                    <p className="truncate text-[10px] text-muted-foreground/70">{row.sublabel}</p>
                  </div>
                  <div className="relative h-2 flex-1 bg-secondary">
                    <div
                      className={cn(
                        "absolute inset-y-0 left-0",
                        row.primary ? "bg-primary" : "bg-muted-foreground"
                      )}
                      style={{ width: `${(row.value / 2) * 100}%` }}
                    />
                  </div>
                  <span className="font-data w-14 shrink-0 text-right text-sm sm:text-base">
                    {formatBrier(row.value)}
                  </span>
                </div>
              ))}
              <p className="font-data text-[10px] uppercase tracking-widest text-muted-foreground">
                Escala de 0 (perfecto) a 2 (lo peor posible)
              </p>
            </div>
            <Explainer title="Qué significa">
              <p>
                El acierto 1X2 solo mira si se eligió bien, no con cuánta
                seguridad. El Brier score sí: castiga mucho estar muy seguro de algo
                que no pasa y poco dudar cuando se falla.
              </p>
              <p>
                Ejemplo: si el modelo da 60 % al local, 25 % al empate y 15 % al
                visitante, y gana el local, su nota es 0.245. La referencia FIFA,
                que siempre da un 100 %, saca 0 cuando acierta pero 2 cuando falla.
                La del 33 % saca siempre 0.667: es la nota de no saber nada.
              </p>
              {beatsBoth ? (
                <p>
                  El modelo ({formatBrier(summary.brier.model)}) mejora a las dos
                  referencias: sus probabilidades describen mejor la incertidumbre
                  real de cada partido que &quot;todo o nada&quot; o &quot;no sé
                  nada&quot;.
                </p>
              ) : (
                <p>
                  El modelo ({formatBrier(summary.brier.model)}) no mejora a las dos
                  referencias a la vez.
                </p>
              )}
            </Explainer>
          </div>
        </section>
      </FadeIn>

      <FadeIn delay={0.1}>
        <section className="mt-12">
          <SectionHeading
            index="04"
            title="Calibración"
            description="¿Lo que el modelo veía al 70 % pasaba un 70 % de las veces?"
          />
          <div className="mt-6 grid gap-8 lg:grid-cols-[3fr_2fr]">
            <CalibrationChart bins={summary.calibration} />
            <Explainer title="Qué significa">
              <p>
                Cada partido aporta tres probabilidades (local, empate y
                visitante): {total * 3} en total. Se agrupan en tramos y, para cada
                tramo, se compara lo que preveía el modelo con lo que ocurrió de
                verdad.
              </p>
              <p>
                Si el modelo está bien calibrado, los puntos caen cerca de la
                diagonal: lo que daba al 70 % pasaba más o menos el 70 % de las
                veces. Un punto por debajo indica exceso de confianza; uno por
                encima, que se quedó corto.
              </p>
              <p>
                Con {total} partidos la muestra es pequeña, sobre todo en los tramos
                altos (ver la columna &quot;Casos&quot;). Desviaciones de unos pocos
                puntos pueden ser simple azar.
              </p>
            </Explainer>
          </div>
        </section>
      </FadeIn>

      {projectedChampion && realChampion && (
        <FadeIn delay={0.1}>
          <section className="mt-12">
            <SectionHeading
              index="05"
              title="Campeón y finalistas"
              description="Proyección previa al torneo frente a la realidad"
            />
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <FinalCard
                kicker="Campeón proyectado"
                team={teamsById.get(projectedChampion.teamId)}
                rank={1}
                finalProb={projectedChampion.snapshot.finalProb}
                championProb={projectedChampion.snapshot.championProb}
                outcome={`Llegó a: ${STAGE_LABELS[projectedChampion.actualStage]}`}
              />
              <FinalCard
                kicker="Campeón real"
                team={teamsById.get(realChampion.teamId)}
                rank={modelRank.get(realChampion.teamId)}
                finalProb={realChampion.snapshot.finalProb}
                championProb={realChampion.snapshot.championProb}
                outcome="Campeón del mundo"
                accent
              />
              {realFinalist && (
                <FinalCard
                  kicker="Finalista real"
                  team={teamsById.get(realFinalist.teamId)}
                  rank={modelRank.get(realFinalist.teamId)}
                  finalProb={realFinalist.snapshot.finalProb}
                  championProb={realFinalist.snapshot.championProb}
                  outcome="Subcampeón"
                />
              )}
            </div>
            <Explainer title="Qué significa" className="mt-6 max-w-3xl">
              <p>
                {projectedChampion.snapshot.championProb < 0.2 &&
                  "Antes del torneo el modelo no tenía un favorito claro: ninguna selección llegaba al 20 % de probabilidad de título. "}
                Su favorita fue {teamsById.get(projectedChampion.teamId)?.name}, pero la
                campeona, {teamsById.get(realChampion.teamId)?.name}, era su{" "}
                {modelRank.get(realChampion.teamId)}.ª opción.
              </p>
              <p>
                El modelo no guardó qué finales concretas salían en sus
                simulaciones, así que aquí se muestra la probabilidad de cada
                selección por separado.{" "}
                <Link href="/proyeccion" className="text-primary underline-offset-4 hover:underline">
                  Ver la proyección ronda a ronda
                </Link>
                .
              </p>
            </Explainer>
          </section>
        </FadeIn>
      )}

      <section className="mb-10 mt-12 border-t border-border pt-6">
        <h2 className="font-data text-xs uppercase tracking-widest text-muted-foreground">
          Cómo se ha calculado
        </h2>
        <ul className="mt-3 flex max-w-3xl list-disc flex-col gap-2 pl-5 text-xs text-muted-foreground">
          <li>
            Predicciones: la última versión guardada antes del inicio de cada
            partido de la fase de grupos.
          </li>
          <li>
            Resultados: openfootball (dominio público), contrastados con otras
            fuentes. Se usa el marcador a los 90 minutos.
          </li>
          <li>
            Referencia FIFA: el ranking FIFA que usaba el modelo antes del torneo.
          </li>
          <li>
            Cada partido, con su predicción y su veredicto, se puede ver en{" "}
            <Link href="/partidos" className="text-primary underline-offset-4 hover:underline">
              Partidos
            </Link>
            .
          </li>
        </ul>
      </section>
    </main>
  );
}

function Explainer({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 text-sm text-muted-foreground", className)}>
      <p className="font-data text-[10px] uppercase tracking-widest text-primary">{title}</p>
      {children}
    </div>
  );
}

function SplitExample({
  example,
  teamsById,
}: {
  example: ReturnType<typeof summarize>["matches"][number];
  teamsById: Map<number, Team>;
}) {
  const { fixture, evaluation, modelProbs } = example;
  const home = fixture.homeTeamId !== null ? teamsById.get(fixture.homeTeamId) : undefined;
  const away = fixture.awayTeamId !== null ? teamsById.get(fixture.awayTeamId) : undefined;
  const score = `${evaluation.actualScoreline.home}-${evaluation.actualScoreline.away}`;

  return (
    <div className="mt-8 border border-border bg-card p-5">
      <p className="font-data text-[10px] uppercase tracking-widest text-primary">
        Caso curioso: 1X2 ✗ · Exacto ✓
      </p>
      <p className="mt-3 text-sm">
        <Link href={`/partidos/${fixture.id}`} className="font-semibold hover:text-primary">
          {home?.name} {score} {away?.name}
        </Link>
      </p>
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
        El marcador más probable para el modelo era {score}, y acertó. Pero, sumando
        todos los marcadores posibles, el resultado más probable era{" "}
        {withArticle(evaluation.predictedOutcome)} (
        {formatPercent(probOf(modelProbs, evaluation.predictedOutcome))}), y{" "}
        {withArticle(evaluation.actualOutcome)} solo tenía un{" "}
        {formatPercent(evaluation.probOfActualOutcome)}. Por eso un mismo partido
        puede fallar el 1X2 y acertar el marcador exacto.
      </p>
    </div>
  );
}

function FinalCard({
  kicker,
  team,
  rank,
  finalProb,
  championProb,
  outcome,
  accent = false,
}: {
  kicker: string;
  team: Team | undefined;
  rank: number | undefined;
  finalProb: number;
  championProb: number;
  outcome: string;
  accent?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-4 border bg-card p-5", accent ? "border-primary" : "border-border")}>
      <div>
        <p className="font-data text-[10px] uppercase tracking-widest text-muted-foreground">{kicker}</p>
        <p className="mt-2 text-2xl font-bold uppercase tracking-tight">{team?.name ?? "?"}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {rank ? `${rank}.ª favorita del modelo · ` : ""}
          {outcome}
        </p>
      </div>
      <div className="flex gap-8">
        <StatValue value={formatPercent(championProb)} label="Prob. de título" accent={accent} />
        <StatValue value={formatPercent(finalProb)} label="Prob. de final" />
      </div>
    </div>
  );
}
