import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/ui/format";

export interface ProjectionGridRow {
  teamId: number;
  name: string;
  groupName: string;
  /** Probabilidad prevista de llegar a cada ronda, en el orden de `stages`. */
  probs: number[];
  /** Indice (en `stages`) de la ultima ronda alcanzada; -1 si cayo en grupos. */
  reachedIndex: number;
  reachedLabel: string;
}

interface ProjectionGridProps {
  stages: string[];
  rows: ProjectionGridRow[];
  caption: string;
}

/**
 * Mapa de calor: una fila por seleccion y una columna por ronda. La
 * intensidad del verde es la probabilidad prevista; las rondas que no
 * alcanzo de verdad quedan apagadas y la ultima que alcanzo lleva un marco.
 */
export function ProjectionGrid({ stages, rows, caption }: ProjectionGridProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-separate border-spacing-0.5 font-data text-xs">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-[10px] uppercase tracking-widest text-muted-foreground">
            <th scope="col" className="px-2 py-2 text-left font-normal">
              Selección
            </th>
            {stages.map((s) => (
              <th key={s} scope="col" className="px-1 py-2 text-center font-normal">
                {s}
              </th>
            ))}
            <th scope="col" className="px-2 py-2 text-right font-normal">
              Llegó a
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.teamId}>
              <th scope="row" className="whitespace-nowrap px-2 py-1.5 text-left font-sans font-normal">
                <span className="text-sm font-semibold">{row.name}</span>
                <span className="ml-2 text-[10px] text-muted-foreground">{row.groupName}</span>
              </th>
              {row.probs.map((p, i) => {
                const reached = i <= row.reachedIndex;
                const isLast = i === row.reachedIndex;
                return (
                  <td
                    key={i}
                    className={cn(
                      "relative h-9 w-[12%] px-1 text-center tabular-nums",
                      reached ? "" : "opacity-35",
                      isLast && "outline-2 -outline-offset-2 outline-foreground"
                    )}
                    style={{
                      backgroundColor: `color-mix(in oklch, var(--primary) ${Math.round(
                        p * 85
                      )}%, var(--secondary))`,
                      color: p > 0.55 ? "var(--primary-foreground)" : "var(--foreground)",
                    }}
                  >
                    {formatPercent(p, p >= 0.995 || p < 0.001 ? 0 : 1)}
                    <span className="sr-only">{reached ? " (alcanzada)" : " (no alcanzada)"}</span>
                  </td>
                );
              })}
              <td className="whitespace-nowrap px-2 text-right text-[11px] uppercase tracking-wider">
                {row.reachedLabel}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
