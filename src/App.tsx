import { useEffect, useMemo, useState } from "react";

import { BarChart } from "./components/BarChart";
import { KpiCards } from "./components/KpiCards";
import { OrdersTable } from "./components/OrdersTable";
import { generateOrders, type Order, REGIONS, STATUSES } from "./lib/data";
import { computeKpis, type Filters, filterOrders, revenueByMonth, revenueByRegion } from "./lib/orders";
import { useTheme } from "./lib/theme";

const DEFAULT_FILTERS: Filters = { query: "", status: "todos", region: "todas" };

/** Los filtros viven en la URL (?q=&estado=&region=) para poder compartir una vista. */
export function filtersFromUrl(search: string): Filters {
  const p = new URLSearchParams(search);
  const status = p.get("estado");
  const region = p.get("region");
  return {
    query: p.get("q") ?? "",
    status: (STATUSES as readonly string[]).includes(status ?? "") ? (status as Filters["status"]) : "todos",
    region: (REGIONS as readonly string[]).includes(region ?? "") ? (region as Filters["region"]) : "todas",
  };
}

function syncUrl(f: Filters) {
  const p = new URLSearchParams(window.location.search);
  const set = (k: string, v: string, empty: string) => (v && v !== empty ? p.set(k, v) : p.delete(k));
  set("q", f.query, "");
  set("estado", f.status, "todos");
  set("region", f.region, "todas");
  const qs = p.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
}

export function App({ orders = generateOrders() }: { orders?: Order[] }) {
  const [theme, toggleTheme] = useTheme();
  const [filters, setFilters] = useState<Filters>(() => ({ ...DEFAULT_FILTERS, ...filtersFromUrl(window.location.search) }));
  useEffect(() => syncUrl(filters), [filters]);

  // Las gráficas e indicadores responden a los mismos filtros que la tabla
  const filtered = useMemo(() => filterOrders(orders, filters), [orders, filters]);
  const kpis = useMemo(() => computeKpis(filtered), [filtered]);
  const byMonth = useMemo(() => revenueByMonth(filtered), [filtered]);
  const byRegion = useMemo(() => revenueByRegion(filtered), [filtered]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-900 dark:text-slate-200">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-indigo-700 focus:px-4 focus:py-2 focus:text-white"
      >
        Saltar al contenido
      </a>
      <header className="border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Panel de ventas 2026</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">Datos de ejemplo generados para la demo</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={theme === "dark"}
            className="shrink-0 whitespace-nowrap rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span aria-hidden="true">{theme === "dark" ? "☀️ " : "🌙 "}</span>
            Modo oscuro
          </button>
        </div>
      </header>

      <main id="main" className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-4 px-4 py-6">
        <KpiCards kpis={kpis} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
          <BarChart title="Ingresos por mes" description="Suma de pedidos no cancelados de cada mes" data={byMonth} />
          <BarChart title="Ingresos por región" description="Regiones de mayor a menor ingreso" data={byRegion} />
        </div>
        <OrdersTable orders={filtered} filters={filters} onFiltersChange={setFilters} />
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 text-sm text-slate-600 dark:text-slate-400">
        Código fuente:{" "}
        <a className="text-indigo-700 underline dark:text-indigo-300" href="https://github.com/ErickPadilla20/ui-dashboard">
          github.com/ErickPadilla20/ui-dashboard
        </a>
      </footer>
    </div>
  );
}
