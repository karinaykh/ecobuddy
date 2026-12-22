# EcoBuddy recycling map

A kid-friendly map of places in Singapore to recycle, donate and repair. Plain scripts, no libraries, no CDN. It works from `file://`.

## Files

| File | What it is |
|---|---|
| `atlas.js`, `atlas.css` | The map page. Exposes `EcoAtlas.mount(root, {still, go})` and `EcoAtlas.unmount()`. |
| `points.js` | `ECO_POINTS`: all map pins. Built by script, do not edit by hand. |
| `guides.js` | `ECO_GUIDES`: kid steps, icons, item words and videos for each category. Edited by hand. |
| `services.js` | Book-a-collection services (no walk-in). Built by script. Load after `guides.js`. |
| `island.js`, `island.webp`, `tiles/` | The island picture. `tiles/` holds sharper pieces for zooming. If `tiles` is `null` in `island.js`, only the single picture is used. |
| `blender/` | Headless Blender scripts that draw the island (`island.py`, `geodata.py`). |
| `tools/build_points.py` | Builds `points.js` and `services.js`. |

## How the app loads it

`index.html` loads these files only when a child opens the Map page: `atlas.css`, `points.js`, `guides.js` and `island.js`, then `services.js` and `atlas.js` together.

- If `island.js` fails, the pins still show without the picture.
- If `services.js` fails, only the collection list is missing.
- If any other file fails, the app shows the old simple map and tries again next time.

## Rebuild the points

From the repo root:

```
python3 map/tools/build_points.py <data folder> map
```

The data folder holds one JSON list per source group (`*.services.json` for collection services). Each row needs `cat`, `name`, `lat`, `lng`, `access` and `source`. The script drops rows outside Singapore or with no name or source, joins repeats within about 25 m, and prints a report. The raw data folder is not in this repo, so keep a copy before you rebuild: an empty folder gives an empty map.

Category ids, in order: `bluebin`, `return`, `ewaste`, `lights`, `clothes`, `giveaway`, `furniture`, `food`, `cash`, `special`.

Only add data you are allowed to publish. NEA's website terms do not allow copying its content with automated tools or republishing it without written permission.

## Sources and licences

The exact page and date for each pin are in `ECO_POINTS.sources`.

| Used for | Source | Date | Licence or terms |
|---|---|---|---|
| Blue bins, e-waste, bulbs, Cash for Trash | data.gov.sg datasets | 2017 to 2024 | [Singapore Open Data Licence](https://data.gov.sg/open-data-licence) |
| Clothes, giveaway, food, repair, special items | Operators' and listing sites' own pages | fetched 2026-12-22 (one list dated 2026-06-15) | Facts with a link back. No photos copied. |
| HDB blocks and storeys, planning areas | data.gov.sg (HDB, URA Master Plan 2019) | 2019 to 2026-11 | Singapore Open Data Licence |
| Coast, water, parks, roads, airport, MRT, landmarks | OpenStreetMap | 2026-12-22 | ODbL |

Keep this credit visible on the map: "© OpenStreetMap contributors. Contains information from data.gov.sg (Singapore Open Data Licence)."

## Known limits

- The e-waste and bulb list is from 2021 to 2022. Shops may have moved or removed their bins.
- Cash for Trash records are from 2017 to 2019 and have not been checked. The cards warn a grown-up to check.
- There are no Return Right machine pins, because that list needs NEA's permission. The app links to the official finder.
- Opening hours and rules change. A grown-up should check before a special trip.
- No public drop-off is confirmed yet for food waste, plastic film, polystyrene, water filters, contact lens cases, X-rays, medicine or scrap metal.
- The town planning boundaries are from 2019, so very new land may be missing.
