/**
 * Datos de ejemplo deterministas (misma semilla → mismos pedidos), para que las
 * pruebas, Lighthouse y la demo vean siempre lo mismo. No representan ventas reales.
 */
export const STATUSES = ["entregado", "enviado", "pendiente", "cancelado"] as const;
export const REGIONS = ["Norte", "Centro", "Occidente", "Sur", "Sureste"] as const;
export const CATEGORIES = ["Electrónica", "Hogar", "Ropa", "Deportes", "Libros"] as const;

export type Status = (typeof STATUSES)[number];
export type Region = (typeof REGIONS)[number];
export type Category = (typeof CATEGORIES)[number];

export interface Order {
  id: string;
  date: string; // YYYY-MM-DD
  customer: string;
  region: Region;
  category: Category;
  status: Status;
  amount: number; // pesos MXN
}

const FIRST = ["Ana", "Luis", "María", "Jorge", "Sofía", "Diego", "Valeria", "Carlos", "Fernanda", "Miguel", "Lucía", "Andrés"];
const LAST = ["García", "Hernández", "López", "Martínez", "Pérez", "Sánchez", "Ramírez", "Torres", "Flores", "Vargas"];

/** PRNG mulberry32: pequeño, rápido y reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rand: () => number, items: readonly T[], weights?: number[]): T {
  if (!weights) return items[Math.floor(rand() * items.length)]!;
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i]!;
    if (r < 0) return items[i]!;
  }
  return items[items.length - 1]!;
}

const BASE_PRICE: Record<Category, number> = { Electrónica: 4200, Hogar: 1600, Ropa: 750, Deportes: 1100, Libros: 380 };

export function generateOrders(count = 480, seed = 2026): Order[] {
  const rand = mulberry32(seed);
  const orders: Order[] = [];
  for (let i = 0; i < count; i++) {
    const month = 1 + Math.floor(rand() * 12);
    const day = 1 + Math.floor(rand() * 28);
    const category = pick(rand, CATEGORIES, [2, 3, 4, 2, 1]);
    // Un poco más de ventas a fin de año
    const seasonal = month >= 11 ? 1.35 : 1;
    const amount = Math.round(BASE_PRICE[category] * (0.4 + rand() * 1.6) * seasonal);
    orders.push({
      id: `PED-${String(1001 + i)}`,
      date: `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      customer: `${pick(rand, FIRST)} ${pick(rand, LAST)}`,
      region: pick(rand, REGIONS, [3, 4, 3, 2, 2]),
      category,
      status: pick(rand, STATUSES, [12, 3, 3, 1]),
      amount,
    });
  }
  return orders;
}
