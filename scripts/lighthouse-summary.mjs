// Resume los reportes de Lighthouse (mediana por URL) en una tabla Markdown.
// Uso: node scripts/lighthouse-summary.mjs <dir> "<título>" [--json salida.json]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [dir, title = "Lighthouse"] = process.argv.slice(2);
const jsonOut = process.argv.includes("--json") ? process.argv[process.argv.indexOf("--json") + 1] : null;
const files = [];
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) walk(join(d, e.name));
    else if (/^lhr-.*\.json$/.test(e.name)) files.push(join(d, e.name));
  }
};
walk(dir);

const cats = ["performance", "accessibility", "best-practices", "seo"];
const byUrl = {};
for (const f of files) {
  const r = JSON.parse(readFileSync(f, "utf8"));
  const url = r.finalDisplayedUrl ?? r.finalUrl;
  (byUrl[url] ??= []).push(Object.fromEntries(cats.map((c) => [c, Math.round(r.categories[c].score * 100)])));
}
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)];
};
const result = Object.fromEntries(
  Object.entries(byUrl).map(([url, runs]) => [url, { runs: runs.length, ...Object.fromEntries(cats.map((c) => [c, median(runs.map((r) => r[c]))])) }]),
);
console.log(`## ${title}\n`);
console.log(`| URL | Runs | Rendimiento | Accesibilidad | Buenas prácticas | SEO |`);
console.log(`|---|---|---|---|---|---|`);
for (const [url, r] of Object.entries(result)) {
  console.log(`| ${url.replace(/^https?:\/\/[^/]+/, "") || "/"} | ${r.runs} | ${r.performance} | ${r.accessibility} | ${r["best-practices"]} | ${r.seo} |`);
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(result, null, 2));
