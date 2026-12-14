import { useId, useState } from "react";

import { type Datum, formatCompact, formatMoney } from "../lib/orders";
import { useWidth } from "../lib/useWidth";

interface Props {
  title: string;
  description: string;
  data: Datum[];
}

const H = 240;
const PAD = { top: 16, right: 8, bottom: 28, left: 48 };

/**
 * Gráfica de barras en SVG puro (sin librerías: menos JS, mejor rendimiento).
 * Accesible: el SVG tiene título y descripción, y los mismos datos se pueden ver como tabla.
 */
export function BarChart({ title, description, data }: Props) {
  const [asTable, setAsTable] = useState(false);
  const id = useId();
  const [boxRef, W] = useWidth<HTMLDivElement>(560);
  const max = Math.max(1, ...data.map((d) => d.value));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const band = innerW / data.length;
  const barW = Math.min(36, band * 0.65);
  const ticks = [0, 0.5, 1].map((t) => t * max);
  const labelEvery = band < 30 ? 2 : 1;
  const best = data.reduce((a, b) => (b.value > a.value ? b : a), data[0] ?? { label: "", value: 0 });

  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-2 flex items-start justify-between gap-4">
        <figcaption>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">{title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">{description}</p>
        </figcaption>
        <button
          type="button"
          onClick={() => setAsTable((v) => !v)}
          aria-pressed={asTable}
          className="shrink-0 rounded-md border border-slate-300 px-2.5 py-1 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {asTable ? "Ver gráfica" : "Ver como tabla"}
        </button>
      </div>

      <div ref={boxRef}>
      {asTable ? (
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th scope="col" className="py-1.5 font-medium">Periodo</th>
              <th scope="col" className="py-1.5 text-right font-medium">Ingresos</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-b border-slate-100 last:border-0 dark:border-slate-700/60">
                <th scope="row" className="py-1.5 font-normal">{d.label}</th>
                <td className="py-1.5 text-right tabular-nums">{formatMoney(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-labelledby={`${id}-t`}
          aria-describedby={`${id}-d`}
          width={W}
          height={H}
          className="block h-auto max-w-full text-slate-600 dark:text-slate-300"
        >
          <title id={`${id}-t`}>{title}</title>
          <desc id={`${id}-d`}>
            {`${description}. Máximo: ${best.label} con ${formatMoney(best.value)}.`}
          </desc>
          {ticks.map((t) => {
            const y = PAD.top + innerH - (t / max) * innerH;
            return (
              <g key={t}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} className="stroke-slate-200 dark:stroke-slate-700" />
                <text x={PAD.left - 6} y={y + 4} textAnchor="end" fontSize="12" fill="currentColor">
                  {formatCompact(t)}
                </text>
              </g>
            );
          })}
          {data.map((d, i) => {
            const h = (d.value / max) * innerH;
            const x = PAD.left + i * band + (band - barW) / 2;
            return (
              <g key={d.label}>
                <rect
                  x={x}
                  y={PAD.top + innerH - h}
                  width={barW}
                  height={h}
                  rx={3}
                  className="fill-indigo-600 dark:fill-indigo-400"
                >
                  <title>{`${d.label}: ${formatMoney(d.value)}`}</title>
                </rect>
                {i % labelEvery === 0 && (
                  <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="currentColor">
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      </div>
    </figure>
  );
}
