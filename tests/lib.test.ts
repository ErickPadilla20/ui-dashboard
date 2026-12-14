import { describe, expect, it, vi } from "vitest";

import { generateOrders, mulberry32, type Order } from "../src/lib/data";
import {
  computeKpis,
  filterOrders,
  formatDate,
  paginate,
  revenueByMonth,
  revenueByRegion,
  sortOrders,
} from "../src/lib/orders";
import { initialTheme } from "../src/lib/theme";

const o = (p: Partial<Order>): Order => ({
  id: "PED-1",
  date: "2026-01-15",
  customer: "Ana López",
  region: "Centro",
  category: "Hogar",
  status: "entregado",
  amount: 100,
  ...p,
});

describe("datos", () => {
  it("son deterministas con la misma semilla", () => {
    expect(generateOrders(50, 7)).toEqual(generateOrders(50, 7));
    expect(generateOrders(50, 7)).not.toEqual(generateOrders(50, 8));
  });

  it("generan valores dentro de rango", () => {
    const orders = generateOrders();
    expect(orders).toHaveLength(480);
    expect(new Set(orders.map((x) => x.id)).size).toBe(480);
    expect(orders.every((x) => x.amount > 0 && /^2026-\d{2}-\d{2}$/.test(x.date))).toBe(true);
  });

  it("mulberry32 devuelve números en [0, 1)", () => {
    const r = mulberry32(1);
    for (let i = 0; i < 100; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("filtros", () => {
  const data = [
    o({ id: "PED-1", customer: "María Pérez", status: "pendiente", region: "Norte" }),
    o({ id: "PED-2", customer: "Luis Gómez", category: "Electrónica" }),
    o({ id: "PED-3", customer: "Sofía Ramírez", status: "cancelado", region: "Sur" }),
  ];

  it("busca sin distinguir acentos ni mayúsculas", () => {
    const r = filterOrders(data, { query: "MARIA perez", status: "todos", region: "todas" });
    expect(r.map((x) => x.id)).toEqual(["PED-1"]);
    expect(filterOrders(data, { query: "electronica", status: "todos", region: "todas" })).toHaveLength(1);
  });

  it("combina estado y región", () => {
    expect(filterOrders(data, { query: "", status: "cancelado", region: "Sur" })).toHaveLength(1);
    expect(filterOrders(data, { query: "", status: "cancelado", region: "Norte" })).toHaveLength(0);
    expect(filterOrders(data, { query: "  ", status: "todos", region: "todas" })).toHaveLength(3);
  });
});

describe("orden y paginación", () => {
  const data = [o({ id: "PED-2", amount: 50 }), o({ id: "PED-1", amount: 50 }), o({ id: "PED-3", amount: 10 })];

  it("ordena números y desempata por id", () => {
    expect(sortOrders(data, "amount", "asc").map((x) => x.id)).toEqual(["PED-3", "PED-1", "PED-2"]);
    expect(sortOrders(data, "amount", "desc").map((x) => x.id)).toEqual(["PED-1", "PED-2", "PED-3"]);
    expect(sortOrders(data, "id", "asc").map((x) => x.id)).toEqual(["PED-1", "PED-2", "PED-3"]);
  });

  it("no muta el arreglo original", () => {
    const copy = [...data];
    sortOrders(data, "id", "asc");
    expect(data).toEqual(copy);
  });

  it("acota la página a los límites", () => {
    const items = Array.from({ length: 25 }, (_, i) => i);
    expect(paginate(items, 3, 10)).toEqual({ rows: [20, 21, 22, 23, 24], pages: 3, page: 3 });
    expect(paginate(items, 99, 10).page).toBe(3);
    expect(paginate(items, -1, 10).page).toBe(1);
    expect(paginate([], 1, 10)).toEqual({ rows: [], pages: 1, page: 1 });
  });
});

describe("agregados", () => {
  const data = [
    o({ amount: 100, date: "2026-01-02" }),
    o({ amount: 300, date: "2026-03-02", status: "pendiente", region: "Norte" }),
    o({ amount: 999, date: "2026-03-05", status: "cancelado" }),
  ];

  it("KPIs excluyen cancelados de los ingresos", () => {
    expect(computeKpis(data)).toEqual({ revenue: 400, orders: 3, avgTicket: 200, deliveredPct: 33 });
    expect(computeKpis([])).toEqual({ revenue: 0, orders: 0, avgTicket: 0, deliveredPct: 0 });
  });

  it("ingresos por mes y por región", () => {
    const months = revenueByMonth(data);
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ label: "Ene", value: 100 });
    expect(months[2]).toEqual({ label: "Mar", value: 300 });
    const regions = revenueByRegion(data);
    expect(regions[0]).toEqual({ label: "Norte", value: 300 });
    expect(regions).toHaveLength(5);
  });

  it("formatea fechas en español", () => {
    expect(formatDate("2026-12-03")).toBe("03 Dic 2026");
  });
});

describe("tema inicial", () => {
  it("usa lo guardado antes que el sistema", () => {
    localStorage.setItem("theme", "dark");
    expect(initialTheme()).toBe("dark");
  });

  it("sigue al sistema si no hay nada guardado", () => {
    vi.mocked(window.matchMedia).mockReturnValueOnce({ matches: true } as MediaQueryList);
    expect(initialTheme()).toBe("dark");
    expect(initialTheme()).toBe("light");
  });

  it("?theme= en la URL tiene prioridad", () => {
    localStorage.setItem("theme", "light");
    window.history.replaceState(null, "", "/?theme=dark");
    expect(initialTheme()).toBe("dark");
    window.history.replaceState(null, "", "/");
  });

  it("tolera un localStorage bloqueado", () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(initialTheme()).toBe("light");
    spy.mockRestore();
  });
});
