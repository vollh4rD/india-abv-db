// GET /api/drinks?category=beer&abv_gt=5&abv_lt=9&state=KA&q=strong&verified=true&limit=50
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = join(process.cwd(), "data", "drinks");
const DRINKS = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort()
  .map((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")));

const HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
  "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800",
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();

export function GET(request) {
  const p = new URL(request.url).searchParams;
  const num = (k) => { const v = p.get(k); if (v == null) return null; const n = Number(v); return Number.isFinite(n) ? n : NaN; };
  const gt = num("abv_gt"), lt = num("abv_lt"), limit = num("limit") ?? 100;
  if ([gt, lt, limit].some(Number.isNaN)) return json({ error: "abv_gt, abv_lt and limit must be numbers" }, 400);

  const category = p.get("category")?.toLowerCase();
  const state = p.get("state")?.toUpperCase();
  const verified = p.get("verified");
  const terms = p.get("q") ? norm(p.get("q")).split(" ") : [];

  const results = DRINKS.filter((d) =>
    (!category || d.category === category) &&
    (gt == null || d.abv > gt) &&
    (lt == null || d.abv < lt) &&
    (!state || !d.states || d.states.includes(state)) &&
    (verified == null || String(d.verified) === verified) &&
    terms.every((t) => norm(`${d.brand} ${d.product} ${d.manufacturer ?? ""} ${d.id}`).includes(t)));

  return json({
    meta: { license: "CC-BY-4.0", total: results.length },
    drinks: results.slice(0, Math.max(1, Math.min(500, limit))),
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: { ...HEADERS, "access-control-allow-methods": "GET, OPTIONS" } });
}
