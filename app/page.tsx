import {
  getAllTeams,
  getLatestGoldenBootSnapshots,
  getLatestTournamentSnapshots,
} from "@/lib/db/static-repository";
import { SectionHeading } from "@/components/section-heading";
import { ProbabilityBar } from "@/components/probability-bar";
import { StatValue } from "@/components/stat-value";
import { FadeIn } from "@/components/fade-in";
import { formatDateTime, formatDecimal, formatPercent } from "@/lib/ui/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const teams = await getAllTeams();
  const teamsById = new Map(teams.map((t) => [t.id, t]));

  const tournament = await getLatestTournamentSnapshots();
  const goldenBoot = await getLatestGoldenBootSnapshots(10);

  const champion = tournament[0];
  const championTeam = champion ? teamsById.get(champion.teamId) : undefined;
  const top10 = tournament.slice(0, 10);
  const lastUpdated = champion ? formatDateTime(champion.createdAt) : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <FadeIn>
        <section className="border-b border-border pb-10">
          <p className="font-data text-xs uppercase tracking-[0.4em] text-primary">
            Mundial 2026 // Modelo predictivo
          </p>
          <h1 className="mt-4 text-4xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
            Asi predice la IA el Mundial
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Simulacion propia (Poisson + Monte Carlo, 10.000 iteraciones) sobre
            los 72 partidos de fase de grupos y el bracket completo de
            eliminacion directa.
          </p>
          {lastUpdated && (
            <p className="mt-6 font-data text-[10px] uppercase tracking-widest text-muted-foreground">
              Ultima actualizacion: {lastUpdated} (hora espanola)
            </p>
          )}

          {championTeam && champion && (
            <div className="mt-8 flex flex-wrap items-end gap-8 border border-border bg-card p-6">
              <StatValue
                value={formatPercent(champion.championProb)}
                label={`Prob. de campeon: ${championTeam.name}`}
                accent
              />
              <StatValue value={String(teams.length)} label="Selecciones simuladas" />
              <StatValue value="10.000" label="Simulaciones del torneo" />
            </div>
          )}
        </section>
      </FadeIn>

      <FadeIn delay={0.1}>
        <section className="mt-12">
          <SectionHeading
            index="01"
            title="Campeon proyectado"
            description="Top 10 por probabilidad de titulo"
          />
          <div className="mt-6 flex flex-col gap-3">
            {top10.map((snap, i) => {
              const team = teamsById.get(snap.teamId);
              if (!team) return null;
              return (
                <ProbabilityBar
                  key={snap.teamId}
                  label={`${i + 1}. ${team.name}`}
                  sublabel={`Grupo ${team.groupName}`}
                  value={snap.championProb}
                  tone={i === 0 ? "primary" : "muted"}
                />
              );
            })}
            {top10.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Todavia no hay datos. Corre pnpm cron:run para generar la
                primera simulacion.
              </p>
            )}
          </div>
        </section>
      </FadeIn>

      {goldenBoot.length > 0 && (
        <FadeIn delay={0.2}>
          <section className="mb-10 mt-12">
            <SectionHeading
              index="02"
              title="Bota de oro proyectada"
              description="Top 10 por probabilidad de maximo goleador"
            />
            <div className="mt-6 flex flex-col gap-3">
              {goldenBoot.map((g, i) => {
                const team = teamsById.get(g.teamId);
                return (
                  <ProbabilityBar
                    key={g.playerId}
                    label={`${i + 1}. ${g.playerName}`}
                    sublabel={
                      team
                        ? `${team.name} - ${formatDecimal(g.expectedGoals, 1)} goles esp.`
                        : undefined
                    }
                    value={g.winProb}
                    tone={i === 0 ? "primary" : "muted"}
                  />
                );
              })}
            </div>
          </section>
        </FadeIn>
      )}
    </main>
  );
}
