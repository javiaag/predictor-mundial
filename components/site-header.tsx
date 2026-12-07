import Link from "next/link";

const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/grupos", label: "Grupos" },
  { href: "/partidos", label: "Partidos" },
  { href: "/proyeccion", label: "Proyección" },
  { href: "/balance", label: "Balance" },
];

/** Barra superior fija, estilo lower-third de transmision. Se oculta en modo captura. */
export function SiteHeader() {
  return (
    <header
      data-capture-hide
      className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link
          href="/"
          className="whitespace-nowrap font-data text-xs uppercase tracking-[0.3em] text-foreground sm:text-sm"
        >
          Mundial 2026 <span className="text-primary">{"// IA"}</span>
        </Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-xs uppercase tracking-widest text-muted-foreground sm:gap-6 sm:text-sm">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
