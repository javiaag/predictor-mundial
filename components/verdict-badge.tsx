import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface VerdictBadgeProps {
  hit: boolean;
  label: string;
  /** Texto de ayuda al pasar el raton (atributo title). */
  title?: string;
  className?: string;
}

/** Marca de acierto o fallo de la prediccion previa frente al resultado real. */
export function VerdictBadge({ hit, label, title, className }: VerdictBadgeProps) {
  const Icon = hit ? Check : X;
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1 border px-1.5 py-0.5 font-data text-[10px] uppercase tracking-widest",
        hit ? "border-primary text-primary" : "border-destructive/60 text-destructive",
        className
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {label}
      <span className="sr-only">{hit ? "acertado" : "fallado"}</span>
    </span>
  );
}
