/** Aviso legal fijo: analisis de entretenimiento, no apuestas. Se oculta en modo captura. */
export function DisclaimerBanner() {
  return (
    <div
      data-capture-hide
      className="border-b border-border bg-secondary/40 px-4 py-1.5 text-center text-[10px] uppercase tracking-wider text-muted-foreground sm:text-xs"
    >
      Analisis estadistico de entretenimiento. No es asesoria de apuestas.
    </div>
  );
}
