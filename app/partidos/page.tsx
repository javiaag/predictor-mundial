import {
  getAllFixtures,
  getAllTeams,
  getLatestPredictions,
} from "@/lib/db/static-repository";
import type { Fixture } from "@/lib/data/types";
import { SectionHeading } from "@/components/section-heading";
import { FixtureRow } from "@/components/fixture-row";
import { formatFixtureStage } from "@/lib/ui/format";

export const dynamic = "force-dynamic";

export default async function PartidosPage() {
  const fixtures = await getAllFixtures();
  const teams = await getAllTeams();
  const teamsById = new Map(teams.map((t) => [t.id, t]));
  const predictions = await getLatestPredictions();
  const predictionsByFixture = new Map(
    predictions.map((p) => [p.fixtureId, p])
  );

  const groups = new Map<string, Fixture[]>();
  for (const fixture of fixtures) {
    const key = fixture.groupName
      ? `Grupo ${fixture.groupName}`
      : formatFixtureStage(fixture.stage);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(fixture);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <SectionHeading
        index="//"
        title="Partidos"
        description="Los 72 partidos de fase de grupos · Horarios en hora espanola"
      />
      <div className="mt-8 flex flex-col gap-10">
        {Array.from(groups.entries()).map(([groupLabel, groupFixtures]) => (
          <section key={groupLabel}>
            <h3 className="font-data text-sm uppercase tracking-[0.3em] text-primary">
              {groupLabel}
            </h3>
            <div className="mt-4 flex flex-col gap-2">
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
          </section>
        ))}
      </div>
    </main>
  );
}
