"use client";

import { useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { formatPercent as pct } from "@/lib/ui/format";

export interface ProjectionSeries {
  teamId: number;
  name: string;
  /** Probabilidad prevista de llegar a cada ronda, en el orden de `stages`. */
  probs: number[];
  /** Indice (en `stages`) de la ultima ronda alcanzada; -1 si cayo en grupos. */
  reachedIndex: number;
  /** Texto de la ronda real alcanzada, ej. "Semifinales". */
  reachedLabel: string;
}

interface ProjectionChartProps {
  /** Etiquetas cortas de las rondas, ej. ["1/16", "1/8", ...]. */
  stages: string[];
  series: ProjectionSeries[];
  defaultTeamId: number;
}

const PRIMARY = "var(--primary)";
const CONTEXT = "var(--muted-foreground)";
const GRID = "var(--secondary)";
const SURFACE = "var(--card)";

/**
 * Curva "hasta donde llega": probabilidad prevista de alcanzar cada ronda.
 * La seleccion elegida va en el acento; el resto queda en gris como contexto.
 * Puntos rellenos en las rondas que alcanzo de verdad, huecos en las que no.
 */
export function ProjectionChart({ stages, series, defaultTeamId }: ProjectionChartProps) {
  const [selectedId, setSelectedId] = useState(defaultTeamId);
  const selected = series.find((s) => s.teamId === selectedId) ?? series[0];

  const data = stages.map((stage, i) => {
    const row: Record<string, number | string> = { stage };
    for (const s of series) row[`t${s.teamId}`] = s.probs[i];
    return row;
  });

  const reachedStage = selected.reachedIndex >= 0 ? stages[selected.reachedIndex] : null;

  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label="Elige una selección"
        className="flex flex-wrap gap-1.5"
      >
        {series.map((s) => {
          const active = s.teamId === selected.teamId;
          return (
            <button
              key={s.teamId}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(s.teamId)}
              className={cn(
                "border px-2.5 py-1 font-data text-[11px] uppercase tracking-wider transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:border-primary hover:text-foreground"
              )}
            >
              {s.name}
            </button>
          );
        })}
      </div>

      <div className="border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p className="text-sm font-semibold uppercase tracking-widest">{selected.name}</p>
          <p className="font-data text-xs text-muted-foreground">
            Llegó hasta: <span className="text-foreground">{selected.reachedLabel}</span>
          </p>
        </div>

        <div className="mt-4 h-72 sm:h-80" aria-hidden>
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 300 }}>
            <ComposedChart data={data} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} strokeWidth={1} vertical={false} />
              <XAxis
                dataKey="stage"
                tickLine={false}
                axisLine={{ stroke: GRID }}
                tick={{ fill: CONTEXT, fontSize: 11, fontFamily: "var(--font-geist-mono)" }}
                padding={{ left: 12, right: 12 }}
              />
              <YAxis
                domain={[0, 1]}
                ticks={[0, 0.25, 0.5, 0.75, 1]}
                tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
                tickLine={false}
                axisLine={false}
                width={44}
                tick={{ fill: CONTEXT, fontSize: 11, fontFamily: "var(--font-geist-mono)" }}
              />
              {reachedStage && (
                <ReferenceLine
                  x={reachedStage}
                  stroke="var(--foreground)"
                  strokeOpacity={0.5}
                  strokeWidth={1}
                  label={{
                    value: "Llegó aquí",
                    position: "insideTopRight",
                    fill: "var(--foreground)",
                    fontSize: 10,
                    fontFamily: "var(--font-geist-mono)",
                  }}
                />
              )}

              {series
                .filter((s) => s.teamId !== selected.teamId)
                .map((s) => (
                  <Line
                    key={s.teamId}
                    dataKey={`t${s.teamId}`}
                    type="monotone"
                    stroke={CONTEXT}
                    strokeOpacity={0.3}
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={false}
                    isAnimationActive={false}
                  />
                ))}

              <Area
                dataKey={`t${selected.teamId}`}
                type="monotone"
                stroke="none"
                fill={PRIMARY}
                fillOpacity={0.1}
                isAnimationActive={false}
                activeDot={false}
              />
              <Line
                key={`sel-${selected.teamId}`}
                dataKey={`t${selected.teamId}`}
                type="monotone"
                stroke={PRIMARY}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                isAnimationActive={false}
                dot={(props: { cx?: number; cy?: number; index?: number }) => {
                  const { cx, cy, index = 0 } = props;
                  if (cx === undefined || cy === undefined) return <g key={index} />;
                  const reached = index <= selected.reachedIndex;
                  return (
                    <circle
                      key={index}
                      cx={cx}
                      cy={cy}
                      r={5}
                      fill={reached ? PRIMARY : SURFACE}
                      stroke={reached ? SURFACE : PRIMARY}
                      strokeWidth={2}
                    />
                  );
                }}
                activeDot={{ r: 6, fill: PRIMARY, stroke: SURFACE, strokeWidth: 2 }}
              />

              <Tooltip
                cursor={{ stroke: "var(--foreground)", strokeOpacity: 0.25, strokeWidth: 1 }}
                content={({ active, label }) => {
                  if (!active || label === undefined) return null;
                  const i = stages.indexOf(String(label));
                  if (i < 0) return null;
                  const reached = i <= selected.reachedIndex;
                  return (
                    <div className="border border-border bg-background px-3 py-2 font-data text-xs shadow-lg">
                      <p className="uppercase tracking-widest text-muted-foreground">{label}</p>
                      <p className="mt-1">
                        {selected.name}: <span className="font-semibold">{pct(selected.probs[i])}</span>
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        {reached ? "Llegó a esta ronda" : "No llegó a esta ronda"}
                      </p>
                    </div>
                  );
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-data text-[10px] uppercase tracking-widest text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-0.5 w-5 bg-primary" /> {selected.name}
          </span>
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-primary" /> Ronda alcanzada
          </span>
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border-2 border-primary" /> Ronda no alcanzada
          </span>
          <span className="flex items-center gap-2">
            <span className="h-0.5 w-5 bg-muted-foreground/40" /> Resto de selecciones
          </span>
        </div>

        <p className="sr-only">
          {selected.name}:{" "}
          {stages.map((s, i) => `${s} ${pct(selected.probs[i])}`).join(", ")}. Llegó hasta{" "}
          {selected.reachedLabel}.
        </p>
      </div>
    </div>
  );
}
