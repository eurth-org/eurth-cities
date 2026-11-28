# Cities

> A friendly note: this tool is part of Eurth's advent calendar, and its door opens on 13 December 2026. Please don't spoil the surprise before then.

How big should your cities be? Cities is a free online city population calculator for worldbuilders: give it a country's population and how many of its people live in towns, and it sizes the ten (or fifty) largest cities by the rank-size rule. It is the web version of Orioni's city population calculator, a Google Sheet that Eurth's members have used for years, and it will live at cities.eurth.org. Made by [Eurth](https://eurth.org), a worldbuilding and roleplay community since 2004.

Status: built and waiting for its door. The calculator, the examples, the guide and the glossary are done and pass every check of the [Eurth tools handbook](https://style.eurth.org/handbook/) as of @eurth/style 1.11; the site goes live on 13 December through the launch workflow. See the [roadmap](roadmap.md) for what's next, what each release added and what's not planned.

## Using it

1. **The people.** Type your country's total population and its urbanisation, the share of people who live in towns and cities. A line under the box says what kind of country that share suits. Or press Random, or start from one of the six examples.
2. **The shape.** Choose a kind of country (primate city, typical, balanced), or set the largest city's share and the rank-size number yourself.
3. **The names.** Name the cities in the table, paste a list of names, or load your nation's profile file. Choose which city is the capital.
4. **Take it away.** "Save & share" has the link that holds everything, the picture, the description, Markdown and the profile file for the other Eurth tools. "Export" writes the cities as Markdown for the forum, wikitext for IIWiki, a wiki table or a CSV.

Nothing is stored anywhere: the link is the save.

## The method

Exactly as in the sheet:

- Urban population = total population x urbanisation.
- City 1, the largest, = 28% of the urban population.
- City n = city 1 / n (the rank-size rule).

The 28%, the power of n (1.0) and the number of cities (10, up to 50) are settings. Nothing is rounded along the way; only what is shown is rounded to whole people, halves up, as a spreadsheet does. A country of 18,361,225 people, 47% of them in towns, has an urban population of 8,629,776 and cities of 2,416,337, 1,208,169, 805,446 … 241,634. Those numbers are a unit test.

## Where things live

| What | Where |
| --- | --- |
| The state, its limits, and cleaning whatever arrives | `src/cities/model.ts` |
| The sums | `src/cities/calc.ts` |
| Numbers in and out ("18.4 million", 2,416,337, 82%) | `src/cities/format.ts` |
| Links: the whole state in the query string | `src/cities/link.ts` |
| The written description, the summary and the notes beside the table | `src/cities/describe.ts` |
| Wikitext: a `{{Largest cities}}` call and a plain table | `src/cities/wikitext.ts` |
| CSV | `src/cities/csv.ts` |
| Naming cities from a list or from the profile | `src/cities/names.ts` |
| Presets for the largest city's share (the primate one also sets the rank-size number) | `src/cities/presets.ts` |
| The Eurth profile's "cities" section, read and written | `src/cities/profile.ts` |
| Six example countries, one of each kind | `src/cities/examples.ts` |
| Real countries to compare with (World Bank snapshot) | `src/cities/world.ts`, `src/data/worldbank.json`, made by `tools/fetch-worldbank.mjs` |
| The guide, with its sources | `src/content/guide.md` (read by `src/content/guide.ts`) |
| The glossary | `src/content/glossary.ts` |
| What to type for urbanisation, by era | `src/content/eras.ts` |
| The picture: a bar chart as SVG | `src/cities/chart.ts` |
| Markdown for the forum | `src/cities/markdown.ts` |
| Random: a country out of the hat | `src/cities/random.ts` |
| Cities' own mark: three towers, the Eurth yurt on the tallest | `src/assets/mark.svg` |
| The calculator itself, a Svelte component | `src/tool/Calculator.svelte`, `src/tool/NumberField.svelte` |
| The pages: calculator, examples, guide, glossary (`_art.ts` draws their pictures at build time) | `src/pages/` |
| Cities' lines of the footer's "With thanks" | `src/components/Thanks.astro` |
| The site's name, address and pages | `eurth.config.mjs` |
| Tests | `tests/` (`shell.test.js` runs the suite's shared checks on the built site) |

The engine in `src/cities/` is plain TypeScript with no browser or framework in it: a country's cities are data, and every export is a function of that data. The site is Astro with one Svelte component, and takes its whole look and shell (header, footer, theme switch, share dialog, offline copy) from [@eurth/style](https://github.com/eurth-org/eurth-style); nothing here has a colour, font or spacing of its own.

## The link

A country's cities live in their link; nothing is stored anywhere.

```
https://cities.eurth.org/?v=1&pop=18361225&urban=47&top=28&exp=1&n=10&cap=1&nation=Teland&names=Selunna~Tavelin~Korrasu
```

`v` is the format's version, `pop` the total population, `urban` the urbanisation in per cent, `top` the largest city's share of the urban population in per cent, `exp` the rank-size exponent, `n` the number of cities, `cap` the capital's rank, `nation` the nation's name and `names` the cities' names by rank, joined with `~`. Another tool can send people here with only some of these (`?pop=12480000&nation=Calderwyn`); the rest take the calculator's starting values.

## The profile

Cities owns the `cities` section of the [Eurth profile](https://github.com/eurth-org/eurth-profile) and writes nothing else. It reads `stats` (population), `names` (place names) and `identity` (the capital's name). The section holds the link, a one-paragraph summary, the inputs (`population`, `urbanisation`), the settings (`largestShare`, `exponent`) and the cities (`list`: name, population, and `capital: true` on one). `src/cities/profile.ts` documents it in full.

## Development

Node 22.23.4 or later (Astro asks for it; CI runs Node 26).

```bash
npm install
```

```bash
npm run dev
```

Before every push, in this order (the tests read the built site):

```bash
npm run check && npm run build && npm test && npm run axe && npm run smoke
```

`npm run smoke` opens the built site in real Chrome and checks what the other tests can't: nothing blocked by the security headers, nothing stored, the site open again without signal. `npm run preview` builds the site and serves it with its real headers (`wrangler dev`). `npm run images` remakes the icons and the sharing image in `public/` with the Chrome on your machine. `npm run data` refreshes the World Bank snapshot in `src/data/`; it asks the World Bank's public API, and nothing else in this repo talks to the network.

## Deployment

Cities is a Cloudflare Worker that serves static files (`dist/`) on cities.eurth.org: no Worker code, so it runs free (`wrangler.jsonc`).

- **Until the door opens, the site doesn't exist.** Pushes to `main` are checked and tested, not deployed.
- **The launch** (`.github/workflows/launch.yml`) starts at 22:30 UTC on 12 December 2026, builds the site as it will be at the door's time, waits for the time in `LAUNCH_AT` (00:00 on 13 December in Brussels) and deploys, which creates the custom domain. If the scheduled run hasn't started by 22:45 UTC, start it by hand from the Actions tab. Delete the workflow once the site is live.
- **After that** every green push to `main` deploys, and the nightly run (`nightly.yml`) takes new 1.x releases of @eurth/style and @eurth/profile, rebuilds, and deploys if anything changed.
- Deploying needs the organisation's `CLOUDFLARE_API_TOKEN` secret; without it the step is skipped with a warning.

## Licence

[Apache 2.0](LICENSE). Made by Orioni for Eurth. Free forever: no ads, no analytics, trackers, cookies or accounts. Made for fiction and fun.
