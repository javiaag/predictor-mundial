import type { Metadata } from "next";
import {
  getAllFixtures,
  getAllTeams,
  getLatestTournamentSnapshots,
} from "@/lib/db/static-repository";
import {
  KNOCKOUT_STAGES,
  STAGE_LABELS,
  STAGE_SHORT_LABELS,
  STAGES,
  actualStageByTeam,
  biggestDisappointments,
  biggestSurprises,
  buildProjections,
  probOfReaching,
  realTopScorers,
  stageIndex,
  type TeamProjection,
} from "@/lib/evaluation/projection";
import type { Team } from "@/lib/data/types";
import { SectionHeading } from "@/components/section-heading";
import { StatValue } from "@/components/stat-value";
import { FadeIn } from "@/components/fade-in";
import { ProjectionChart, type ProjectionSeries } from "@/components/projection-chart";
import { ProjectionGrid, type ProjectionGridRow } from "@/components/projection-grid";
import { formatDateTime, formatPercent } from "@/lib/ui/format";

export const metadata: Metadata = {
  title: "Proyección frente a realidad | Predictor Mundial 2026",
  description:
    "Qué probabilidad daba el modelo a cada selección de llegar a cada ronda antes del Mundial 2026, frente a la ronda que alcanzó de verdad.",
};

const STAGE_COLUMNS = KNOCKOUT_STAGES.map((s) => STAGE_SHORT_LABELS[s]);

/** Indice de la ultima ronda alcanzada dentro de las columnas de eliminatoria. */
function reachedColumnIndex(p: TeamProjection): number {
  return stageIndex(p.actualStage) - 1;
}

/** "llegar a cuartos", "llegar a la final", "ser campeón"... */
const REACH_PHRASE: Record<(typeof STAGES)[number], string> = {
  group: "jugar el Mundial",
  round_of_32: "llegar a dieciseisavos",
  round_of_16: "llegar a octavos",
  quarterfinal: "llegar a cuartos",
  semifinal: "llegar a semifinales",
  final: "llegar a la final",
  champion: "ser campeón",
};

function toRow(p: TeamProjection, team: Team): ProjectionGridRow & ProjectionSeries {
  return {
    teamId: p.teamId,
    name: team.name,
    groupName: team.groupName,
    probs: KNOCKOUT_STAGES.map((s) => probOfReaching(p.snapshot, s)),
    reachedIndex: reachedColumnIndex(p),
    reachedLabel: STAGE_LABELS[p.actualStage],
  };
}

export default async function ProyeccionPage() {
  const [teams, fixtures, snapshots] = await Promise.all([
    getAllTeams(),
    getAllFixtures(),
    getLatestTournamentSnapshots(),
  ]);
  const teamsById = new Map(teams.map((t) => [t.id, t]));
  const actual = actualStageByTeam(
    fixtures,
    teams.map((t) => t.id)
  );
  // Las fotos ya vienen ordenadas por probabilidad de campeon.
  const projections = buildProjections(snapshots, actual);
  const modelRank = new Map(projections.map((p, i) => [p.teamId, i + 1]));

  const champion = projections.find((p) => p.actualStage === "champion");
  const championTeam = champion ? teamsById.get(champion.teamId) : undefined;
  const semifinalists = projections.filter(
    (p) => stageIndex(p.actualStage) >= stageIndex("semifinal")
  );
  const semisInModelTop4 = semifinalists.filter((p) => (modelRank.get(p.teamId) ?? 99) <= 4);

  // Filas destacadas: las 10 favoritas del modelo y todas las que llegaron a cuartos.
  const featured = projections.filter(
    (p, i) => i < 10 || stageIndex(p.actualStage) >= stageIndex("quarterfinal")
  );
  const featuredRows = featured.flatMap((p) => {
    const team = teamsById.get(p.teamId);
    return team ? [toRow(p, team)] : [];
  });
  const allRows = projections.flatMap((p) => {
    const team = teamsById.get(p.teamId);
    return team ? [toRow(p, team)] : [];
  });

  const surprises = biggestSurprises(projections);
  const disappointments = biggestDisappointments(projections);
  const scorers = realTopScorers(fixtures, 5);
  const snapshotAt = snapshots[0]?.createdAt;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <FadeIn>
        <section className="border-b border-border pb-10">
          <p className="font-data text-xs uppercase tracking-[0.4em] text-primary">
            Mundial 2026 // Proyección frente a realidad
          </p>
          <h1 className="mt-4 text-4xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl">
            <span className="block">Lo que esperaba el modelo.</span>
            <span className="block text-muted-foreground">Lo que pasó.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Antes del primer partido, el modelo simuló el Mundial completo 10.000
            veces y anotó con qué frecuencia llegaba cada selección a cada ronda.
            Aquí se compara esa foto previa con la ronda a la que llegó cada una
            de verdad.
          </p>
          {snapshotAt && (
            <p className="mt-6 font-data text-[10px] uppercase tracking-widest text-muted-foreground">
              Simulación del {formatDateTime(snapshotAt)} (hora española), previa al torneo
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-6 border border-border bg-card p-6">
            <StatValue
              value={`${semisInModelTop4.length} de ${semifinalists.length}`}
              label="Semifinalistas que eran el top 4 del modelo"
              accent
            />
            {champion && championTeam && (
              <>
                <StatValue
                  value={`${modelRank.get(champion.teamId)}.º`}
                  label={`Puesto de ${championTeam.name} (campeón) en el modelo`}
                />
                <StatValue
                  value={formatPercent(champion.snapshot.championProb)}
                  label={`Prob. de título que daba a ${championTeam.name}`}
                />
              </>
            )}
          </div>
        </section>
      </FadeIn>

      <FadeIn delay={0.1}>
        <section className="mt-12">
          <SectionHeading
            index="01"
            title="Ronda a ronda"
            description="Probabilidad prevista de llegar a cada ronda"
          />
          <p className="mt-4 max-w-3xl text-sm text-muted-foreground">
            Cada línea muestra cómo se iban reduciendo las opciones de una
            selección a medida que el torneo avanza. Elige una para verla en
            verde: los puntos rellenos son las rondas a las que llegó; los
            huecos, las que no.
          </p>
          <div className="mt-6">
            <ProjectionChart
              stages={STAGE_COLUMNS}
              series={featuredRows}
              defaultTeamId={champion?.teamId ?? featuredRows[0].teamId}
            />
          </div>
        </section>
      </FadeIn>

      <FadeIn delay={0.15}>
        <section className="mt-12">
          <SectionHeading
            index="02"
            title="Mapa de la proyección"
            description="Las 10 favoritas y todas las que llegaron a cuartos"
          />
          <p className="mt-4 max-w-3xl text-sm text-muted-foreground">
            Cuanto más intenso el verde, más probable lo veía el modelo. Las
            rondas que la selección no llegó a jugar aparecen apagadas, y la
            última que alcanzó lleva un marco blanco.
          </p>
          <div className="mt-6">
            <ProjectionGrid
              stages={STAGE_COLUMNS}
              rows={featuredRows}
              caption="Probabilidad prevista de llegar a cada ronda frente a la ronda alcanzada"
            />
          </div>
          <details className="group mt-4 border border-border">
            <summary className="cursor-pointer px-4 py-3 font-data text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary">
              Ver las {allRows.length} selecciones
            </summary>
            <div className="border-t border-border p-2">
              <ProjectionGrid
                stages={STAGE_COLUMNS}
                rows={allRows}
                caption="Las 48 selecciones: probabilidad prevista de llegar a cada ronda frente a la ronda alcanzada"
              />
            </div>
          </details>
        </section>
      </FadeIn>

      <FadeIn delay={0.2}>
        <section className="mt-12 grid gap-10 lg:grid-cols-2">
          <TeamList
            index="03"
            title="Más lejos de lo esperado"
            description="Superaron la ronda que el modelo veía probable"
            items={surprises}
            teamsById={teamsById}
            kind="surprise"
          />
          <TeamList
            index="04"
            title="Antes de lo esperado"
            description="Cayeron antes de la ronda que el modelo veía probable"
            items={disappointments}
            teamsById={teamsById}
            kind="disappointment"
          />
        </section>
        <p className="mt-4 text-xs text-muted-foreground">
          &quot;Lo esperado&quot; es la ronda más lejana a la que el modelo daba al
          menos un 50 % de probabilidad de llegar.
        </p>
      </FadeIn>

      {scorers.length > 0 && (
        <FadeIn delay={0.25}>
          <section className="mt-12">
            <SectionHeading
              index="05"
              title="Máximos goleadores"
              description="Dato real, sin comparación"
            />
            <p className="mt-4 max-w-3xl text-sm text-muted-foreground">
              El modelo no guardó ninguna proyección de la Bota de Oro antes del
              torneo, así que no hay predicción con la que compararlos. Se
              muestran solo los goles reales (sin contar autogoles).
            </p>
            <ol className="mt-6 flex flex-col divide-y divide-border border border-border bg-card">
              {scorers.map((s) => (
                <li
                  key={`${s.teamId}:${s.name}`}
                  className="flex items-center justify-between gap-4 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold">{s.name}</p>
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {teamsById.get(s.teamId)?.name ?? "?"}
                    </p>
                  </div>
                  <p className="font-data text-right">
                    <span className="text-2xl font-semibold">{s.goals}</span>
                    <span className="ml-1.5 text-xs text-muted-foreground">
                      {s.goals === 1 ? "gol" : "goles"}
                      {s.penalties > 0 && ` · ${s.penalties} pen.`}
                    </span>
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </FadeIn>
      )}

      <section className="mb-10 mt-12 border-t border-border pt-6">
        <h2 className="font-data text-xs uppercase tracking-widest text-muted-foreground">
          Cómo leer esta página
        </h2>
        <ul className="mt-3 flex max-w-3xl list-disc flex-col gap-2 pl-5 text-xs text-muted-foreground">
          <li>
            Es una única foto previa al torneo. El modelo no volvió a simular el
            cuadro con los resultados ya jugados, así que no hay una curva de
            cómo cambiaron las probabilidades día a día.
          </li>
          <li>
            En la simulación, el cuadro de eliminatorias se ordenaba por ranking
            FIFA, no con el cruce oficial del torneo. Las probabilidades por
            ronda son una aproximación.
          </li>
          <li>
            Una probabilidad baja no es un error por sí sola: un 10 % ocurre una
            de cada diez veces. El acierto del modelo partido a partido se mide
            en el balance.
          </li>
        </ul>
      </section>
    </main>
  );
}

function TeamList({
  index,
  title,
  description,
  items,
  teamsById,
  kind,
}: {
  index: string;
  title: string;
  description: string;
  items: TeamProjection[];
  teamsById: Map<number, Team>;
  kind: "surprise" | "disappointment";
}) {
  return (
    <div>
      <SectionHeading index={index} title={title} description={description} />
      <ol className="mt-6 flex flex-col divide-y divide-border border border-border bg-card">
        {items.map((p) => {
          const team = teamsById.get(p.teamId);
          const next = STAGES[stageIndex(p.actualStage) + 1];
          const detail =
            kind === "surprise"
              ? `Le daba un ${formatPercent(p.probOfActualStage)} de ${REACH_PHRASE[p.actualStage]}`
              : next && p.probOfGoingFurther !== null
                ? `Le daba un ${formatPercent(p.probOfGoingFurther)} de ${REACH_PHRASE[next]}`
                : null;
          return (
            <li key={p.teamId} className="flex flex-col gap-1.5 px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="text-sm font-semibold">{team?.name ?? "?"}</p>
                <p className="font-data text-[11px] uppercase tracking-wider">
                  <span className="text-muted-foreground">
                    Esperado {STAGE_LABELS[p.expectedStage]} →{" "}
                  </span>
                  <span className={kind === "surprise" ? "text-primary" : "text-destructive"}>
                    {STAGE_LABELS[p.actualStage]}
                  </span>
                </p>
              </div>
              {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
