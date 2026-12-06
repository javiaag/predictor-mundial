import { cn } from "@/lib/utils";
import type { FixtureStatus } from "@/lib/data/types";

const STATUS_LABELS: Record<FixtureStatus, string> = {
  scheduled: "Proximo",
  live: "En vivo",
  finished: "Finalizado",
};

interface FixtureStatusBadgeProps {
  status: FixtureStatus;
  className?: string;
}

/** Badge de estado del partido: Proximo / En vivo / Finalizado. */
export function FixtureStatusBadge({ status, className }: FixtureStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-1.5 py-0.5 font-data text-[10px] uppercase tracking-widest",
        status === "live"
          ? "border-primary text-primary"
          : "border-border text-muted-foreground",
        className
      )}
    >
      {status === "live" && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
      )}
      {STATUS_LABELS[status]}
    </span>
  );
}
