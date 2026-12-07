import {
  getAllFixtures,
  getAllTeams,
  getLatestPredictions,
} from "@/lib/db/static-repository";
import type { Fixture, FixtureStage } from "@/lib/data/types";
import { SectionHeading } from "@/components/section-heading";
import { FixtureRow } from "@/components/fixture-row";
import { formatFixtureStage } from "@/lib/ui/format";

const KNOCKOUT_ORDER: FixtureStage[] = [
  "round_of_32",
  "round_of_16",
  "quarterfinal",
  "semifinal",
  "third_place",
  "final",
];

function byKickoff(a: Fixture, b: Fixture): number {
  return (a.kickoffAt ?? "").localeCompare(b.kickoffAt ?? "") || a.id - b.id;
}

export default async function PartidosPage() {
  const fixtures = await getAllFixtures();
  const teams = await getAllTeams();
  const teamsById = new Map(teams.map((t) => [t.id, t]));
  const predictions = await getLatestPredictions();
  const predictionsByFixture = new Map(
    predictions.map((p) => [p.fixtureId, p])
  );

  const groupNames = Array.from(
    new Set(fixtures.map((f) => f.groupName).filter((g): g is string => g !== null))
  ).sort();

  const sections: { label: string; fixtures: Fixture[] }[] = [
    ...groupNames.map((g) => ({
      label: `Grupo ${g}`,
      fixtures: fixtures.filter((f) => f.groupName === g).sort(byKickoff),
    })),
    ...KNOCKOUT_ORDER.map((stage) => ({
      label: formatFixtureStage(stage),
      fixtures: fixtures.filter((f) => f.stage === stage).sort(byKickoff),
    })),
  ].filter((s) => s.fixtures.length > 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <SectionHeading
        index="//"
        title="Partidos"
        description={`Los ${fixtures.length} partidos del Mundial · Horarios en hora española`}
      />
      <p className="mt-4 max-w-3xl text-xs text-muted-foreground sm:text-sm">
        Los 72 partidos de fase de grupos muestran la predicción guardada antes
        del partido frente al resultado real (a los 90 minutos). Las
        eliminatorias no tienen predicción guardada: el cuadro no se conocía
        cuando se generaron las predicciones.
      </p>
      <div className="mt-8 flex flex-col gap-10">
        {sections.map((section) => (
          <section key={section.label}>
            <h3 className="font-data text-sm uppercase tracking-[0.3em] text-primary">
              {section.label}
            </h3>
            <div className="mt-4 flex flex-col gap-2">
              {section.fixtures.map((fixture) => (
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
