# India ABV DB

An open dataset of alcoholic drinks sold in India, with the ABV (% alcohol by volume) declared on their labels. It's served as a free static JSON API plus a small query endpoint.

> **Not for deciding whether you can drive.** ABV values come from labels, and many are maximums ("< 8%"). India's legal driving limit is 30 mg per 100 ml of blood (Motor Vehicles Act, Section 185).

## Use it

| Endpoint | What |
|---|---|
| `/v1/drinks.json` | Every drink, with metadata |
| `/v1/drinks/{id}.json` | One drink |
| `/v1/categories/{category}.json` | e.g. `beer`, `whisky` |
| `/v1/brands/{brand-slug}.json` | e.g. `kingfisher` |
| `/v1/index.json` | Categories and brands, with counts |
| `/v1/search-index.json` | Compact list for search-as-you-type |
| `/v1/drinks.csv` | Spreadsheet export |
| `/api/drinks?category=beer&abv_gt=5&state=KA&q=strong&verified=true&limit=50` | Filtered query |
| `/schema.json` | JSON Schema for an entry |
| `/llms.txt` | Description for LLMs and agents |

All endpoints are read-only, CORS-open and edge-cached.

## Entry format

There's one file per drink: `data/drinks/{id}.json`. See [`schema.json`](schema.json).

```json
{
  "id": "kingfisher-strong",
  "brand": "Kingfisher",
  "product": "Strong",
  "manufacturer": "United Breweries",
  "category": "beer",
  "abv": 8,
  "abv_qualifier": "max",
  "pack_sizes_ml": [330, 500, 650],
  "sources": [{ "type": "label-photo", "url": "https://...", "checked": "2026-12-01" }],
  "verified": true
}
```

- `abv_qualifier`: `exact`, `max` (the label says "< X%" or "max X%", so `abv` is the upper bound), or `range` (also set `abv_min`).
- `states`: only set this when the ABV differs by state. Use 2-letter state codes (`KA`, `MH`, ...).
- `verified`: set to `true` only once the ABV is confirmed against a cited source.

## Contribute

1. Add or edit a file in `data/drinks/`. The file name must equal the `id`.
2. Cite a source. A label photo is best, then the brand website, an excise listing or a retailer listing.
3. Run `npm run build` (Node 20+, no dependencies). CI runs the same check on every PR.

## Development

```bash
npm run validate   # check data
npm run build      # validate + generate public/
npx vercel dev     # serve static files and /api locally
```

## License

The data in `data/` and all generated output are licensed under [CC BY 4.0](LICENSE-DATA). Credit: "India ABV DB contributors". Code is MIT.
