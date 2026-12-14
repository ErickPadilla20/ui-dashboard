import type { Order } from "./data";

const HEADERS = ["pedido", "fecha", "cliente", "region", "categoria", "estado", "monto_mxn"];

const escape = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV con BOM para que Excel abra bien los acentos. */
export function ordersToCsv(orders: Order[]): string {
  const rows = orders.map((o) => [o.id, o.date, o.customer, o.region, o.category, o.status, o.amount].map(escape).join(","));
  return "﻿" + [HEADERS.join(","), ...rows].join("\n");
}

export function downloadCsv(orders: Order[], filename = "pedidos.csv"): void {
  const url = URL.createObjectURL(new Blob([ordersToCsv(orders)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
