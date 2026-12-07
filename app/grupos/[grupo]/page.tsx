import { notFound } from "next/navigation";
import {
  getFixturesByGroup,
  getGroupNames,
  getLatestPredictions,
  getLatestTournamentSnapshots,
  getTeamsByGroup,
} from "@/lib/db/static-repository";
import { SectionHeading } from "@/components/section-heading";
import { ProbabilityBar } from "@/components/probability-bar";
import { FixtureRow } from "@/components/fixture-row";
import { FadeIn } from "@/components/fade-in";

export const dynamicParams = false;

export async function generateStaticParams() {
  const groups = await getGroupNames();
  return groups.map((g) => ({ grupo: g.toLowerCase() }));
}

export default async function GrupoPage({
  params,
}: {
  params: Promise<{ grupo: string }>;
}) {
  const { grupo } = await params;
  const groupName = grupo.toUpperCase();

  const teams = await getTeamsByGroup(groupName);
  if (teams.length === 0) notFound();

  const teamsById = new Map(teams.map((t) => [t.id, t]));
  const snapshots = await getLatestTournamentSnapshots();
  const snapshotsByTeam = new Map(snapshots.map((s) => [s.teamId, s]));

  const standings = teams
    .map((team) => ({ team, snapshot: snapshotsByTeam.get(team.id) }))
    .sort(
      (a, b) =>
        (b.snapshot?.groupAdvanceProb ?? 0) - (a.snapshot?.groupAdvanceProb ?? 0)
    );

  const groupFixtures = await getFixturesByGroup(groupName);
  const predictions = await getLatestPredictions();
  const predictionsByFixture = new Map(predictions.map((p) => [p.fixtureId, p]));

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <SectionHeading
        index={`Grupo ${groupName}`}
        title="Tabla proyectada"
        description="Probabilidad de avanzar y de ser campeón"
      />

      <div className="mt-6 flex flex-col gap-4">
        {standings.map(({ team, snapshot }, i) => (
          <FadeIn key={team.id} delay={i * 0.05}>
            <div className="border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-data text-lg text-primary">
                    {i + 1}
                  </span>
                  <span className="font-semibold">{team.name}</span>
                  {team.isHost && (
                    <span className="border border-border px-1.5 py-0.5 font-data text-[10px] uppercase text-muted-foreground">
                      Sede
                    </span>
                  )}
                </div>
                <span className="font-data text-xs text-muted-foreground">
                  FIFA #{team.fifaRank ?? "N/D"}
                </span>
              </div>
              <div className="mt-3 flex flex-col gap-2">
                <ProbabilityBar
                  label="Avanza de grupo"
                  value={snapshot?.groupAdvanceProb ?? 0}
                />
                <ProbabilityBar
                  label="Campeón"
                  value={snapshot?.championProb ?? 0}
                  tone="info"
                />
              </div>
            </div>
          </FadeIn>
        ))}
      </div>

      <div className="mt-12">
        <SectionHeading
          index="//"
          title="Partidos"
          description={`Jornadas del grupo ${groupName} · Horarios en hora española`}
        />
        <div className="mt-6 flex flex-col gap-2">
          {groupFixtures.map((fixture) => (
            <FixtureRow
              key={fixture.id}
              fixture={fixture}
              home={teamsById.get(fixture.homeTeamId)}
              away={teamsById.get(fixture.awayTeamId)}
              prediction={predictionsByFixture.get(fixture.id) ?? null}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
