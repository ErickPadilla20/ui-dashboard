import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it } from "vitest";

import { App, filtersFromUrl } from "../src/App";
import { generateOrders } from "../src/lib/data";

const orders = generateOrders(60, 11);

async function axeViolations(container: HTMLElement) {
  // jsdom no calcula estilos: el contraste lo mide Lighthouse en el navegador real
  const result = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

describe("accesibilidad (axe-core)", () => {
  it("sin violaciones en modo claro", async () => {
    const { container } = render(<App orders={orders} />);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("sin violaciones en modo oscuro y con las gráficas como tabla", async () => {
    const user = userEvent.setup();
    const { container } = render(<App orders={orders} />);
    await user.click(screen.getByRole("button", { name: /modo oscuro/i }));
    for (const b of screen.getAllByRole("button", { name: "Ver como tabla" })) await user.click(b);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("tiene landmarks, encabezado principal y enlace para saltar al contenido", () => {
    render(<App orders={orders} />);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Panel de ventas");
    expect(screen.getByRole("link", { name: "Saltar al contenido" })).toHaveAttribute("href", "#main");
    expect(screen.getAllByRole("img")).toHaveLength(2);
  });
});

describe("modo oscuro", () => {
  it("alterna la clase, aria-pressed y lo recuerda", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    const toggle = screen.getByRole("button", { name: /modo oscuro/i });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    await user.click(toggle);
    expect(document.documentElement).not.toHaveClass("dark");
  });
});

describe("tabla filtrable", () => {
  it("filtra por estado y actualiza el conteo e indicadores", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    const total = orders.length;
    expect(screen.getByRole("status")).toHaveTextContent(`${total} pedidos`);

    await user.selectOptions(screen.getByLabelText("Estado"), "cancelado");
    const cancelled = orders.filter((o) => o.status === "cancelado").length;
    expect(screen.getByRole("status")).toHaveTextContent(new RegExp(`^${cancelled} pedido`));
    const kpis = screen.getByRole("region", { name: "Indicadores" });
    expect(within(kpis).getAllByText("$0")).toHaveLength(2); // ingresos y ticket: cancelados no suman
  });

  it("limpia los filtros con un botón que solo aparece si hay filtros", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Región"), "Sur");
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(screen.getByLabelText("Región")).toHaveValue("todas");
    expect(screen.getByRole("status")).toHaveTextContent(`${orders.length} pedidos`);
  });

  it("busca y muestra el estado vacío", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    await user.type(screen.getByLabelText("Buscar"), "no-existe-xyz");
    expect(screen.getByText("Ningún pedido coincide con los filtros.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("0 pedidos");
  });

  it("filtra por región y por búsqueda exacta de id", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    await user.selectOptions(screen.getByLabelText("Región"), "Norte");
    expect(screen.getByRole("status")).toHaveTextContent(
      new RegExp(`^${orders.filter((o) => o.region === "Norte").length} pedido`),
    );
    await user.selectOptions(screen.getByLabelText("Región"), "todas");
    await user.type(screen.getByLabelText("Buscar"), orders[0]!.id);
    expect(screen.getByRole("status")).toHaveTextContent(/^1 pedido$/);
  });

  it("ordena con los encabezados y expone aria-sort", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    const header = screen.getByRole("columnheader", { name: /monto/i });
    expect(header).toHaveAttribute("aria-sort", "none");
    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    const firstAmount = Math.min(...orders.map((o) => o.amount));
    const rows = screen.getAllByRole("row");
    expect(rows[1]).toHaveTextContent(new Intl.NumberFormat("es-MX").format(firstAmount));
    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "descending");
  });

  it("pagina de 10 en 10", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    expect(screen.getByText("Página 1 de 6")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Página 2 de 6")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    expect(screen.getByText("Página 1 de 6")).toBeInTheDocument();
  });

  it("cambia el tamaño de página y regresa a la primera", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.selectOptions(screen.getByLabelText("Por página"), "25");
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(26);
  });
});

describe("gráficas", () => {
  it("se pueden ver como tabla con los mismos datos", async () => {
    const user = userEvent.setup();
    render(<App orders={orders} />);
    const [monthToggle] = screen.getAllByRole("button", { name: "Ver como tabla" });
    await user.click(monthToggle!);
    expect(monthToggle).toHaveAttribute("aria-pressed", "true");
    const table = screen.getByRole("table", { name: "Ingresos por mes" });
    expect(within(table).getAllByRole("row")).toHaveLength(13);
    await user.click(screen.getByRole("button", { name: "Ver gráfica" }));
    expect(screen.getAllByRole("img")).toHaveLength(2);
  });

  it("el SVG describe el valor máximo", () => {
    render(<App orders={orders} />);
    const [chart] = screen.getAllByRole("img");
    expect(chart).toHaveAccessibleDescription(/Máximo: \w+ con \$/);
  });
});

describe("filtros en la URL", () => {
  it("se leen al cargar e ignoran valores inválidos", () => {
    expect(filtersFromUrl("?q=ana&estado=pendiente&region=Sur")).toEqual({ query: "ana", status: "pendiente", region: "Sur" });
    expect(filtersFromUrl("?estado=perdido&region=Marte")).toEqual({ query: "", status: "todos", region: "todas" });
  });

  it("se escriben al cambiar y conservan otros parámetros", async () => {
    window.history.replaceState(null, "", "/?theme=dark");
    const user = userEvent.setup();
    render(<App orders={orders} />);
    await user.selectOptions(screen.getByLabelText("Estado"), "enviado");
    expect(window.location.search).toBe("?theme=dark&estado=enviado");
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(window.location.search).toBe("?theme=dark");
    window.history.replaceState(null, "", "/");
  });

  it("arranca con los filtros de la URL", () => {
    window.history.replaceState(null, "", "/?region=Norte");
    render(<App orders={orders} />);
    expect(screen.getByLabelText("Región")).toHaveValue("Norte");
    window.history.replaceState(null, "", "/");
  });
});
