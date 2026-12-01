// Builds the static API into public/.
import { mkdirSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { loadDrinks } from "./lib.mjs";

const OUT = new URL("../public/", import.meta.url).pathname;
const BASE = process.env.SITE_URL || "https://india-abv-db.vercel.app";
const drinks = loadDrinks().map(({ raw }) => JSON.parse(raw)).sort((a, b) => a.id.localeCompare(b.id));
const meta = {
  name: "India ABV DB",
  license: "CC-BY-4.0",
  attribution: "India ABV DB contributors, https://github.com/vollh4rD/india-abv-db",
  disclaimer: "ABV values are as declared on labels and may be maximums. Not for determining fitness to drive.",
  generated: new Date().toISOString(),
  count: drinks.length,
};

rmSync(OUT, { recursive: true, force: true });
const w = (p, data) => {
  const f = OUT + p; mkdirSync(f.slice(0, f.lastIndexOf("/")), { recursive: true });
  writeFileSync(f, typeof data === "string" ? data : JSON.stringify(data));
};
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const group = (key) => drinks.reduce((m, d) => ((m[key(d)] ||= []).push(d), m), {});

w("v1/drinks.json", { meta, drinks });
for (const d of drinks) w(`v1/drinks/${d.id}.json`, d);
const cats = group((d) => d.category);
for (const [c, list] of Object.entries(cats)) w(`v1/categories/${c}.json`, { meta: { ...meta, count: list.length }, drinks: list });
const brands = group((d) => slug(d.brand));
for (const [b, list] of Object.entries(brands)) w(`v1/brands/${b}.json`, { meta: { ...meta, count: list.length }, drinks: list });
w("v1/index.json", {
  meta,
  categories: Object.fromEntries(Object.entries(cats).map(([k, v]) => [k, v.length])),
  brands: Object.fromEntries(Object.entries(brands).map(([k, v]) => [k, { name: v[0].brand, count: v.length }])),
});
w("v1/search-index.json", drinks.map((d) => ({ id: d.id, name: `${d.brand} ${d.product}`, category: d.category, abv: d.abv, q: d.abv_qualifier })));

const csvCell = (v) => { const s = v == null ? "" : Array.isArray(v) ? v.join("|") : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const cols = ["id", "brand", "product", "manufacturer", "category", "abv", "abv_qualifier", "abv_min", "pack_sizes_ml", "states", "verified"];
w("v1/drinks.csv", [cols.join(","), ...drinks.map((d) => cols.map((c) => csvCell(d[c])).join(","))].join("\n") + "\n");

copyFileSync(new URL("../schema.json", import.meta.url), OUT + "schema.json");
w("llms.txt", `# India ABV DB

> Open dataset (CC BY 4.0) of alcoholic drinks sold in India with their label-declared ABV (% alcohol by volume). ${drinks.length} entries.

Values are as printed on labels. abv_qualifier "max" means the label says "< X%" or "max X%"; treat abv as an upper bound. verified=false means the value has not yet been checked against a cited source. Not for determining fitness to drive.

## Endpoints
- [All drinks](${BASE}/v1/drinks.json)
- [One drink](${BASE}/v1/drinks/{id}.json)
- [By category](${BASE}/v1/categories/{category}.json): ${Object.keys(cats).join(", ")}
- [By brand](${BASE}/v1/brands/{brand-slug}.json)
- [Index of categories and brands](${BASE}/v1/index.json)
- [Search index](${BASE}/v1/search-index.json)
- [CSV](${BASE}/v1/drinks.csv)
- [Query API](${BASE}/api/drinks?category=beer&abv_gt=5&q=strong): params category, abv_gt, abv_lt, state, q, verified, limit
- [JSON Schema](${BASE}/schema.json)
`);
w("index.html", `<!doctype html><meta charset="utf-8"><title>India ABV DB</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:3rem auto;padding:0 1rem}code{background:#eee;padding:0 .25em}</style>
<h1>India ABV DB</h1><p>Open dataset of ${drinks.length} drinks sold in India with label-declared ABV. Licensed CC BY 4.0.</p>
<ul><li><a href="/v1/drinks.json">/v1/drinks.json</a></li><li><a href="/v1/index.json">/v1/index.json</a></li><li><a href="/v1/drinks.csv">/v1/drinks.csv</a></li>
<li><a href="/api/drinks?category=beer">/api/drinks?category=beer</a></li><li><a href="/schema.json">/schema.json</a></li><li><a href="/llms.txt">/llms.txt</a></li></ul>
<p><a href="https://github.com/vollh4rD/india-abv-db">Source and contributions on GitHub</a>. Not for determining fitness to drive.</p>`);

console.log(`Built ${drinks.length} drinks, ${Object.keys(cats).length} categories, ${Object.keys(brands).length} brands -> public/`);
