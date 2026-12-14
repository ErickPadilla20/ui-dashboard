import { formatMoney, type Kpis } from "../lib/orders";

export function KpiCards({ kpis }: { kpis: Kpis }) {
  const items = [
    { label: "Ingresos", value: formatMoney(kpis.revenue), hint: "sin cancelados" },
    { label: "Pedidos", value: kpis.orders.toLocaleString("es-MX"), hint: "con los filtros actuales" },
    { label: "Ticket promedio", value: formatMoney(kpis.avgTicket), hint: "por pedido válido" },
    { label: "Entregados", value: `${kpis.deliveredPct} %`, hint: "del total" },
  ];
  return (
    <section aria-label="Indicadores">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <dt className="text-sm font-medium text-slate-600 dark:text-slate-300">{k.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">{k.value}</dd>
            <dd className="text-xs text-slate-600 dark:text-slate-400">{k.hint}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
