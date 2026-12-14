import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

export function initialTheme(): Theme {
  // ?theme=dark|light fuerza el tema (lo usa Lighthouse para medir ambos)
  const forced = new URLSearchParams(window.location.search).get("theme");
  if (forced === "light" || forced === "dark") return forced;
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // almacenamiento bloqueado: seguimos con la preferencia del sistema
  }
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Tema claro/oscuro: respeta el sistema y recuerda la elección del usuario. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // sin almacenamiento: el tema vale solo para esta visita
    }
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  return [theme, toggle];
}
