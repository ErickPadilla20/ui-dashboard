import { describe, expect, it, vi } from "vitest";

import { downloadCsv, ordersToCsv } from "../src/lib/csv";
import type { Order } from "../src/lib/data";

const order: Order = {
  id: "PED-1",
  date: "2026-05-01",
  customer: 'Ana "La Jefa" López',
  region: "Centro",
  category: "Electrónica",
  status: "entregado",
  amount: 1234,
};

describe("CSV", () => {
  it("lleva BOM, encabezados y escapa comillas", () => {
    const csv = ordersToCsv([order]);
    expect(csv.startsWith("﻿pedido,fecha")).toBe(true);
    expect(csv.split("\n")[1]).toBe('PED-1,2026-05-01,"Ana ""La Jefa"" López",Centro,Electrónica,entregado,1234');
  });

  it("descarga un archivo pedidos.csv", () => {
    const create = vi.fn(() => "blob:x");
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    downloadCsv([order]);
    expect(create).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith("blob:x");
    click.mockRestore();
  });
});
