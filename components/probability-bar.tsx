import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/ui/format";

interface ProbabilityBarProps {
  label: string;
  value: number;
  sublabel?: string;
  tone?: "primary" | "info" | "warning" | "danger" | "muted";
  /** Marca la fila como lo que ocurrio en realidad (archivo del Mundial). */
  highlight?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<ProbabilityBarProps["tone"]>, string> = {
  primary: "bg-primary",
  info: "bg-chart-2",
  warning: "bg-chart-3",
  danger: "bg-chart-5",
  muted: "bg-muted-foreground",
};

/** Fila "label + barra horizontal + porcentaje", la unidad base de toda la UI. */
export function ProbabilityBar({
  label,
  value,
  sublabel,
  tone = "primary",
  highlight = false,
  className,
}: ProbabilityBarProps) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  // Ancho minimo legible para que valores bajos (puestos 5-10 de un ranking)
  // no desaparezcan como una linea de 1px.
  const barWidth = pct > 0 ? Math.max(pct, 4) : 0;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="w-28 shrink-0 sm:w-40">
        <p
          className={cn(
            "truncate text-xs uppercase tracking-wider sm:text-sm",
            highlight ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {highlight && <span className="mr-1.5 text-primary">●</span>}
          {label}
        </p>
        {sublabel && (
          <p className="truncate text-[10px] text-muted-foreground/70">{sublabel}</p>
        )}
      </div>
      <div className="relative h-2 flex-1 overflow-hidden bg-secondary">
        <div
          className={cn("absolute inset-y-0 left-0", TONE_CLASSES[tone])}
          style={{ width: `${barWidth}%` }}
        />
      </div>
      <span className="font-data w-14 shrink-0 text-right text-sm sm:text-base">
        {formatPercent(value)}
      </span>
    </div>
  );
}
