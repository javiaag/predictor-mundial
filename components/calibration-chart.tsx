"use client";

import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPercent } from "@/lib/ui/format";

export interface CalibrationPoint {
  from: number;
  to: number;
  count: number;
  meanPredicted: number;
  observed: number;
}

const PRIMARY = "var(--primary)";
const MUTED = "var(--muted-foreground)";
const GRID = "var(--secondary)";
const SURFACE = "var(--card)";
const TICK = { fill: MUTED, fontSize: 11, fontFamily: "var(--font-geist-mono)" };
const TICKS = [0, 0.2, 0.4, 0.6, 0.8, 1];

function rangeLabel(b: CalibrationPoint): string {
  return `${Math.round(b.from * 100)}–${Math.round(b.to * 100)} %`;
}

/**
 * Calibracion: en el eje X lo que preveia el modelo (media de cada tramo), en
 * el Y lo que paso de verdad. Sobre la diagonal, el modelo esta bien calibrado.
 */
export function CalibrationChart({ bins }: { bins: CalibrationPoint[] }) {
  const data = bins.filter((b) => b.count > 0);

  return (
    <div className="min-w-0 border border-border bg-card p-4 sm:p-6">
      <div className="mx-auto aspect-square max-h-[420px] w-full max-w-[460px]" aria-hidden>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 420, height: 420 }}
        >
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 24, left: 8 }}>
            <CartesianGrid stroke={GRID} strokeWidth={1} />
            <XAxis
              type="number"
              dataKey="meanPredicted"
              domain={[0, 1]}
              ticks={TICKS}
              tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
              tickLine={false}
              axisLine={{ stroke: GRID }}
              tick={TICK}
              label={{
                value: "Probabilidad prevista",
                position: "insideBottom",
                offset: -16,
                fill: MUTED,
                fontSize: 11,
              }}
            />
            <YAxis
              type="number"
              domain={[0, 1]}
              ticks={TICKS}
              tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
              tickLine={false}
              axisLine={false}
              width={44}
              tick={TICK}
              label={{
                value: "Frecuencia real",
                angle: -90,
                position: "insideLeft",
                offset: 4,
                fill: MUTED,
                fontSize: 11,
                style: { textAnchor: "middle" },
              }}
            />
            <ReferenceLine
              segment={[
                { x: 0, y: 0 },
                { x: 1, y: 1 },
              ]}
              stroke={MUTED}
              strokeOpacity={0.6}
              strokeWidth={1}
              strokeDasharray="0"
            />
            <Line
              dataKey="observed"
              type="linear"
              stroke={PRIMARY}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              isAnimationActive={false}
              dot={{ r: 6, fill: PRIMARY, stroke: SURFACE, strokeWidth: 2 }}
              activeDot={{ r: 8, fill: PRIMARY, stroke: SURFACE, strokeWidth: 2 }}
            />
            <Tooltip
              cursor={false}
              content={({ active, payload }) => {
                const b = payload?.[0]?.payload as CalibrationPoint | undefined;
                if (!active || !b) return null;
                return (
                  <div className="max-w-[240px] border border-border bg-background px-3 py-2 font-data text-xs shadow-lg">
                    <p className="uppercase tracking-widest text-muted-foreground">
                      Tramo {rangeLabel(b)}
                    </p>
                    <p className="mt-1">
                      Previsto: <span className="font-semibold">{formatPercent(b.meanPredicted)}</span>
                    </p>
                    <p>
                      Ocurrió: <span className="font-semibold">{formatPercent(b.observed)}</span>
                    </p>
                    <p className="mt-0.5 text-muted-foreground">{b.count} probabilidades</p>
                  </div>
                );
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-2 font-data text-[10px] uppercase tracking-widest text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-primary" /> Modelo
        </span>
        <span className="flex items-center gap-2">
          <span className="h-px w-5 bg-muted-foreground" /> Calibración perfecta
        </span>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[300px] font-data text-xs tabular-nums">
          <caption className="sr-only">
            Calibración: probabilidad prevista frente a frecuencia real por tramos
          </caption>
          <thead>
            <tr className="border-b border-border text-[10px] uppercase tracking-widest text-muted-foreground">
              <th scope="col" className="py-2 text-left font-normal">Tramo</th>
              <th scope="col" className="py-2 text-right font-normal">Casos</th>
              <th scope="col" className="py-2 text-right font-normal">Previsto</th>
              <th scope="col" className="py-2 text-right font-normal">Ocurrió</th>
            </tr>
          </thead>
          <tbody>
            {bins.map((b) => (
              <tr key={b.from} className="border-b border-border/60 last:border-0">
                <th scope="row" className="py-2 text-left font-normal text-muted-foreground">
                  {rangeLabel(b)}
                </th>
                <td className="py-2 text-right">{b.count}</td>
                <td className="py-2 text-right">{b.count ? formatPercent(b.meanPredicted) : "N/D"}</td>
                <td className="py-2 text-right">{b.count ? formatPercent(b.observed) : "N/D"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
