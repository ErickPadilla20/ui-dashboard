# ui-dashboard

Panel web de ventas **responsivo y accesible (WCAG 2.1 AA)** con tabla filtrable, gráficas y modo oscuro.

**Objetivo:** Lighthouse ≥ 90 en rendimiento y accesibilidad, medido en producción en cada despliegue.

**Stack:** React 19 · TypeScript · Tailwind CSS 4 · Vite · Vitest + Testing Library + axe-core · Lighthouse CI · GitHub Actions · Vercel

**Demo:** https://ui-dashboard-zerorypers-projects.vercel.app (modo oscuro: [`?theme=dark`](https://ui-dashboard-zerorypers-projects.vercel.app/?theme=dark))

## Resultados (13 de diciembre de 2026)

Lighthouse (móvil, configuración por defecto) contra el **sitio público**, 5 corridas por tema en cada despliegue:

| Métrica | Tema claro | Tema oscuro |
|---|---|---|
| Rendimiento | **100** | **100** |
| Accesibilidad | **100** | **100** |
| Buenas prácticas | 100 | 100 |

El mismo resultado (mediana de 5) se repitió en los 5 despliegues de producción. Además:

- **33 pruebas**, con axe-core sin violaciones en ambos temas; cobertura 96 % de líneas.
- **Commit → producción:** mediana de 1 min 48 s en 5 despliegues (máx. 2 min 2 s).
- Un commit con pruebas rotas fue **bloqueado por CI** y nunca llegó a producción.
- SEO marca 63 porque Vercel responde con `X-Robots-Tag: noindex` en este dominio `*.vercel.app` (verificado en las cabeceras), no por el código de la página. No es parte del objetivo.

## Qué incluye

- **Indicadores**: ingresos, pedidos, ticket promedio y % entregados. Responden a los filtros.
- **Gráficas** de ingresos por mes y por región, en SVG propio (sin librería de gráficas, para no cargar JS de más). Cada una tiene título y descripción accesibles, y un botón **Ver como tabla** con los mismos datos para quien no puede ver la gráfica.
- **Tabla de pedidos**: búsqueda sin acentos ni mayúsculas, filtros por estado y región (guardados en la URL para compartir la vista), orden por cualquier columna (`aria-sort`), paginación de 10/25/50, exportación a CSV y conteo anunciado a lectores de pantalla (`aria-live`).
- **Modo oscuro**: sigue la preferencia del sistema, recuerda la elección y se aplica antes de pintar (sin parpadeo). `?theme=dark` lo fuerza, y así Lighthouse mide el contraste de ambos temas.
- **Responsivo**: en celular la tabla se desplaza dentro de su propio contenedor (enfocable con teclado) sin desbordar la página, y las gráficas se dibujan al ancho real para que el texto no se encoja.

Los datos son **de ejemplo**: 480 pedidos generados con una semilla fija, así que la demo, las pruebas y Lighthouse ven siempre lo mismo.

## Accesibilidad (WCAG 2.1 AA)

| Criterio | Cómo se cumple |
|---|---|
| 1.1.1 Contenido no textual | Gráficas con `<title>`/`<desc>` y vista de tabla equivalente |
| 1.3.1 Información y relaciones | `<table>` con `caption`, `th scope`, landmarks (`header`, `main`, `nav`), `<label>` en cada control |
| 1.4.1 Uso del color | El estado del pedido va en texto, no solo en color |
| 1.4.3 Contraste | Paleta verificada por Lighthouse en tema claro y oscuro |
| 1.4.10 Reajuste | Sin scroll horizontal de la página a 320 px de ancho |
| 2.1.1 Teclado | Todo es operable con teclado; la tabla desplazable es enfocable |
| 2.4.1 Evitar bloques | Enlace "Saltar al contenido" |
| 2.4.7 Foco visible | Contorno de 3 px en ambos temas |
| 4.1.2 Nombre, función, valor | `aria-pressed` en los botones de alternar, `aria-sort` en encabezados |
| 4.1.3 Mensajes de estado | Conteo de resultados en `role="status"` |

Las pruebas corren **axe-core** sobre la app en modo claro y oscuro (también con las gráficas como tabla), y fallan ante cualquier violación.

## Pipeline

```mermaid
flowchart LR
    push[push a main] --> Q[typecheck + lint + pruebas<br/>con axe-core, cobertura ≥ 80 %]
    push --> L[Lighthouse sobre el build<br/>falla si &lt; 90]
    Q --> D[vercel build + deploy --prod]
    L --> D
    D --> V[verifica /version.json == SHA]
    V --> P[Lighthouse en producción<br/>5 corridas × 2 temas, falla si &lt; 90]
```

Un solo secreto en GitHub: `VERCEL_TOKEN` (o `TOKEN`). `scripts/configure-vercel.sh` crea el proyecto en Vercel si no existe.

## Desarrollo local

```bash
npm ci
npm run dev             # http://localhost:5173
npm run test:coverage   # pruebas + axe-core + cobertura
npm run build && npm run lighthouse   # requiere Chrome instalado
```
