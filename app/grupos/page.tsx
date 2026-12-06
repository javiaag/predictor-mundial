import Link from "next/link";
import {
  getAllTeams,
  getGroupNames,
  getLatestTournamentSnapshots,
} from "@/lib/db/static-repository";
import { SectionHeading } from "@/components/section-heading";
import { ProbabilityBar } from "@/components/probability-bar";
import { FadeIn } from "@/components/fade-in";

export const dynamic = "force-dynamic";

export default async function GruposPage() {
  const groups = await getGroupNames();
  const teams = await getAllTeams();
  const snapshots = await getLatestTournamentSnapshots();
  const snapshotsByTeam = new Map(snapshots.map((s) => [s.teamId, s]));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <SectionHeading
        index="//"
        title="Grupos"
        description="Fase de grupos: Mundial 2026"
      />
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((groupName, i) => {
          const groupTeams = teams
            .filter((t) => t.groupName === groupName)
            .map((team) => ({ team, snapshot: snapshotsByTeam.get(team.id) }))
            .sort(
              (a, b) =>
                (b.snapshot?.groupAdvanceProb ?? 0) -
                (a.snapshot?.groupAdvanceProb ?? 0)
            );
          const leader = groupTeams[0];

          return (
            <FadeIn key={groupName} delay={i * 0.03}>
              <Link
                href={`/grupos/${groupName.toLowerCase()}`}
                className="block border border-border bg-card p-5 transition-colors hover:border-primary"
              >
                <p className="font-data text-xs uppercase tracking-[0.3em] text-primary">
                  Grupo {groupName}
                </p>
                <ul className="mt-4 flex flex-col gap-1.5">
                  {groupTeams.map(({ team }) => (
                    <li
                      key={team.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span>{team.name}</span>
                      {team.isHost && (
                        <span className="font-data text-[10px] uppercase text-muted-foreground">
                          Sede
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {leader?.snapshot && (
                  <div className="mt-4 border-t border-border pt-3">
                    <ProbabilityBar
                      label="Favorito"
                      sublabel={leader.team.name}
                      value={leader.snapshot.groupAdvanceProb}
                    />
                  </div>
                )}
              </Link>
            </FadeIn>
          );
        })}
      </div>
    </main>
  );
}
