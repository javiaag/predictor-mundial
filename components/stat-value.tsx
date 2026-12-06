import { cn } from "@/lib/utils";

interface StatValueProps {
  value: string;
  label: string;
  accent?: boolean;
  className?: string;
}

/** Numero grande como protagonista, con etiqueta pequena debajo. */
export function StatValue({ value, label, accent = false, className }: StatValueProps) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <span
        className={cn(
          "font-data text-3xl font-semibold sm:text-4xl",
          accent ? "text-primary" : "text-foreground"
        )}
      >
        {value}
      </span>
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground sm:text-xs">
        {label}
      </span>
    </div>
  );
}
