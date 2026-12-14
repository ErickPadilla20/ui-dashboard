import { useMemo, useState } from "react";

import { downloadCsv } from "../lib/csv";
import { type Order, REGIONS, type Status, STATUSES } from "../lib/data";
import {
  type Filters,
  formatDate,
  formatMoney,
  paginate,
  type SortDir,
  type SortKey,
  sortOrders,
} from "../lib/orders";

const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: "id", label: "Pedido" },
  { key: "date", label: "Fecha" },
  { key: "customer", label: "Cliente" },
  { key: "region", label: "Región" },
  { key: "category", label: "Categoría" },
  { key: "status", label: "Estado" },
  { key: "amount", label: "Monto", numeric: true },
];

// Contraste AA en ambos temas; el estado también va en texto, no solo en color
const BADGE: Record<Status, string> = {
  entregado: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-100",
  enviado: "bg-sky-100 text-sky-900 dark:bg-sky-900/60 dark:text-sky-100",
  pendiente: "bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100",
  cancelado: "bg-rose-100 text-rose-900 dark:bg-rose-900/60 dark:text-rose-100",
};

const PAGE_SIZES = [10, 25, 50] as const;
const control =
  "mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100";

interface Props {
  orders: Order[];
  filters: Filters;
  onFiltersChange: (f: Filters) => void;
}

export function OrdersTable({ orders, filters, onFiltersChange }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "date", dir: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);

  const sorted = useMemo(() => sortOrders(orders, sort.key, sort.dir), [orders, sort]);
  const { rows, pages, page: current } = paginate(sorted, page, pageSize);

  const update = (patch: Partial<Filters>) => {
    onFiltersChange({ ...filters, ...patch });
    setPage(1);
  };
  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  return (
    <section aria-labelledby="orders-title" className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="border-b border-slate-200 p-4 dark:border-slate-700">
        <h2 id="orders-title" className="text-base font-semibold text-slate-900 dark:text-slate-50">
          Pedidos
        </h2>
        <form role="search" className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={(e) => e.preventDefault()}>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Buscar
            <input
              type="search"
              value={filters.query}
              onChange={(e) => update({ query: e.target.value })}
              placeholder="Pedido, cliente o categoría"
              className={control}
            />
          </label>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Estado
            <select value={filters.status} onChange={(e) => update({ status: e.target.value as Filters["status"] })} className={control}>
              <option value="todos">Todos</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s[0]!.toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Región
            <select value={filters.region} onChange={(e) => update({ region: e.target.value as Filters["region"] })} className={control}>
              <option value="todas">Todas</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </form>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p role="status" aria-live="polite" className="text-sm text-slate-600 dark:text-slate-300">
            {orders.length === 1 ? "1 pedido" : `${orders.length.toLocaleString("es-MX")} pedidos`}
          </p>
          <div className="flex items-center gap-2">
          {(filters.query || filters.status !== "todos" || filters.region !== "todas") && (
            <button
              type="button"
              onClick={() => update({ query: "", status: "todos", region: "todas" })}
              className="rounded-md px-2 py-1 text-sm font-medium text-indigo-700 underline hover:no-underline dark:text-indigo-300"
            >
              Limpiar filtros
            </button>
          )}
            <button
              type="button"
              onClick={() => downloadCsv(sorted)}
              disabled={orders.length === 0}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Exportar CSV
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de pedidos, desplazable">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">
            Pedidos ordenados por {COLUMNS.find((c) => c.key === sort.key)!.label.toLowerCase()},{" "}
            {sort.dir === "asc" ? "ascendente" : "descendente"}
          </caption>
          <thead className="bg-slate-50 dark:bg-slate-900/40">
            <tr>
              {COLUMNS.map((c) => {
                const active = sort.key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                    className={`px-4 py-2 font-medium text-slate-700 dark:text-slate-200 ${c.numeric ? "text-right" : ""}`}
                  >
                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 rounded hover:underline">
                      {c.label}
                      <span aria-hidden="true">{active ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}</span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-8 text-center text-slate-600 dark:text-slate-300">
                  Ningún pedido coincide con los filtros.
                </td>
              </tr>
            ) : (
              rows.map((o) => (
                <tr key={o.id} className="border-t border-slate-100 dark:border-slate-700/60">
                  <th scope="row" className="whitespace-nowrap px-4 py-2 font-mono font-normal text-slate-900 dark:text-slate-100">{o.id}</th>
                  <td className="whitespace-nowrap px-4 py-2">{formatDate(o.date)}</td>
                  <td className="px-4 py-2">{o.customer}</td>
                  <td className="px-4 py-2">{o.region}</td>
                  <td className="px-4 py-2">{o.category}</td>
                  <td className="px-4 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[o.status]}`}>{o.status}</span>
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatMoney(o.amount)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <nav aria-label="Paginación" className="flex items-center justify-between gap-2 border-t border-slate-200 p-3 text-sm dark:border-slate-700">
        <button
          type="button"
          onClick={() => setPage(current - 1)}
          disabled={current === 1}
          className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-50 dark:border-slate-600"
        >
          Anterior
        </button>
        <div className="flex items-center gap-3">
          <span aria-current="page">
            Página {current} de {pages}
          </span>
          <label className="flex items-center gap-2">
            <span>Por página</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900"
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          onClick={() => setPage(current + 1)}
          disabled={current === pages}
          className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-50 dark:border-slate-600"
        >
          Siguiente
        </button>
      </nav>
    </section>
  );
}
