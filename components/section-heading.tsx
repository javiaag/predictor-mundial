interface SectionHeadingProps {
  index?: string;
  title: string;
  description?: string;
}

/** Encabezado de seccion: indice estilo terminal + titulo en mayusculas + linea inferior. */
export function SectionHeading({ index, title, description }: SectionHeadingProps) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-2">
      <div className="flex items-baseline gap-3">
        {index && <span className="font-data text-sm text-primary">{index}</span>}
        <h2 className="text-lg font-semibold uppercase tracking-widest sm:text-xl">{title}</h2>
      </div>
      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  );
}
