import Link from "next/link";

/** Aviso de archivo: el Mundial termino y la web quedo congelada. Se oculta en modo captura. */
export function ArchiveBanner() {
  return (
    <div
      data-capture-hide
      className="border-b border-border bg-background px-4 py-2 text-center font-data text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:text-xs"
    >
      Mundial 2026 finalizado ·{" "}
      <Link href="/balance" className="text-primary underline-offset-4 hover:underline">
        Ver balance del modelo
      </Link>
    </div>
  );
}
