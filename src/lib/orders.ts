import { type Order, REGIONS, type Region, type Status } from "./data";

export interface Filters {
  query: string;
  status: Status | "todos";
  region: Region | "todas";
}

export type SortKey = "id" | "date" | "customer" | "region" | "category" | "status" | "amount";
export type SortDir = "asc" | "desc";

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Busca en id, cliente y categoría sin distinguir mayúsculas ni acentos. */
export function filterOrders(orders: Order[], f: Filters): Order[] {
  const q = normalize(f.query.trim());
  return orders.filter(
    (o) =>
      (f.status === "todos" || o.status === f.status) &&
      (f.region === "todas" || o.region === f.region) &&
      (!q || normalize(`${o.id} ${o.customer} ${o.category}`).includes(q)),
  );
}

export function sortOrders(orders: Order[], key: SortKey, dir: SortDir): Order[] {
  const factor = dir === "asc" ? 1 : -1;
  return [...orders].sort((a, b) => {
    const va = a[key];
    const vb = b[key];
    const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "es");
    return cmp * factor || a.id.localeCompare(b.id);
  });
}

export function paginate<T>(items: T[], page: number, pageSize: number): { rows: T[]; pages: number; page: number } {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const safe = Math.min(Math.max(1, page), pages);
  return { rows: items.slice((safe - 1) * pageSize, safe * pageSize), pages, page: safe };
}

export interface Kpis {
  revenue: number;
  orders: number;
  avgTicket: number;
  deliveredPct: number;
}

/** Los ingresos no cuentan pedidos cancelados. */
export function computeKpis(orders: Order[]): Kpis {
  const valid = orders.filter((o) => o.status !== "cancelado");
  const revenue = valid.reduce((s, o) => s + o.amount, 0);
  const delivered = orders.filter((o) => o.status === "entregado").length;
  return {
    revenue,
    orders: orders.length,
    avgTicket: valid.length ? Math.round(revenue / valid.length) : 0,
    deliveredPct: orders.length ? Math.round((delivered / orders.length) * 100) : 0,
  };
}

export const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export interface Datum {
  label: string;
  value: number;
}

export function revenueByMonth(orders: Order[]): Datum[] {
  const totals = new Array(12).fill(0) as number[];
  for (const o of orders) {
    if (o.status === "cancelado") continue;
    const m = Number(o.date.slice(5, 7)) - 1;
    totals[m] = (totals[m] ?? 0) + o.amount;
  }
  return MONTHS.map((label, i) => ({ label, value: totals[i]! }));
}

export function revenueByRegion(orders: Order[]): Datum[] {
  return REGIONS.map((region) => ({
    label: region,
    value: orders.filter((o) => o.region === region && o.status !== "cancelado").reduce((s, o) => s + o.amount, 0),
  })).sort((a, b) => b.value - a.value);
}

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("es-MX", { notation: "compact", maximumFractionDigits: 1 });

export const formatMoney = (n: number) => mxn.format(n);
export const formatCompact = (n: number) => compact.format(n);
export const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
};
