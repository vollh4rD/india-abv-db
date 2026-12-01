import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const DATA_DIR = new URL("../data/drinks/", import.meta.url).pathname;
export const schema = JSON.parse(readFileSync(new URL("../schema.json", import.meta.url), "utf8"));

export function loadDrinks() {
  return readdirSync(DATA_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => ({ file, raw: readFileSync(join(DATA_DIR, file), "utf8") }));
}
