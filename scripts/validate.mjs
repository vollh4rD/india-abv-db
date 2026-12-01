// Dependency-free validator for data/drinks/*.json against schema.json plus extra rules.
import { loadDrinks, schema } from "./lib.mjs";

const P = schema.properties;
const errors = [];
const seen = new Set();
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s) <= new Date();

for (const { file, raw } of loadDrinks()) {
  const err = (m) => errors.push(`${file}: ${m}`);
  let d;
  try { d = JSON.parse(raw); } catch (e) { err(`invalid JSON (${e.message})`); continue; }
  if (raw !== JSON.stringify(d, null, 2) + "\n") err("not formatted (2-space JSON, trailing newline)");

  for (const k of schema.required) if (!(k in d)) err(`missing "${k}"`);
  for (const k of Object.keys(d)) if (!(k in P)) err(`unknown field "${k}"`);

  if (typeof d.id !== "string" || !new RegExp(P.id.pattern).test(d.id)) err("id must be a lowercase slug");
  else if (`${d.id}.json` !== file) err(`id "${d.id}" must match file name`);
  if (seen.has(d.id)) err("duplicate id"); seen.add(d.id);

  for (const k of ["brand", "product", "manufacturer", "notes"])
    if (k in d && (typeof d[k] !== "string" || !d[k].trim())) err(`"${k}" must be a non-empty string`);
  if (!P.category.enum.includes(d.category)) err(`category must be one of ${P.category.enum.join(", ")}`);
  if (typeof d.abv !== "number" || d.abv <= 0 || d.abv > 80) err("abv must be a number in (0, 80]");
  if (!P.abv_qualifier.enum.includes(d.abv_qualifier)) err("abv_qualifier must be exact | max | range");
  if (d.abv_qualifier === "range") {
    if (typeof d.abv_min !== "number" || d.abv_min <= 0 || d.abv_min >= d.abv) err("range needs 0 < abv_min < abv");
  } else if ("abv_min" in d) err("abv_min only allowed when abv_qualifier is range");

  if ("pack_sizes_ml" in d) {
    const p = d.pack_sizes_ml;
    if (!Array.isArray(p) || !p.every((n) => Number.isInteger(n) && n > 0) || new Set(p).size !== p.length)
      err("pack_sizes_ml must be unique positive integers");
  }
  if ("states" in d && (!Array.isArray(d.states) || !d.states.every((s) => /^[A-Z]{2}$/.test(s))))
    err("states must be 2-letter state codes");

  if (!Array.isArray(d.sources)) err("sources must be an array");
  else d.sources.forEach((s, i) => {
    const sp = P.sources.items.properties;
    if (!sp.type.enum.includes(s?.type)) err(`sources[${i}].type invalid`);
    if (!isDate(s?.checked)) err(`sources[${i}].checked must be a past YYYY-MM-DD date`);
    if ("url" in s && !/^https?:\/\/\S+$/.test(s.url)) err(`sources[${i}].url must be http(s)`);
    for (const k of Object.keys(s ?? {})) if (!(k in sp)) err(`sources[${i}] unknown field "${k}"`);
  });

  if (typeof d.verified !== "boolean") err("verified must be boolean");
  if (d.verified === true && !(d.sources?.length > 0)) err("verified entries need at least one source");

  // Sanity bounds per category, to catch typos like 428 or 4.28 for spirits.
  const bounds = { beer: [0.5, 12], wine: [5, 16], "sparkling-wine": [5, 15], cider: [1, 10], rtd: [1, 15],
    whisky: [30, 70], rum: [30, 75], vodka: [30, 60], gin: [30, 60], brandy: [30, 60], tequila: [30, 55], feni: [30, 50] };
  const b = bounds[d.category];
  if (b && typeof d.abv === "number" && (d.abv < b[0] || d.abv > b[1]))
    err(`abv ${d.abv} looks wrong for ${d.category} (expected ${b[0]}-${b[1]})`);
}

if (errors.length) { console.error(errors.join("\n")); console.error(`\n${errors.length} error(s)`); process.exit(1); }
console.log(`OK: ${seen.size} drinks valid`);
