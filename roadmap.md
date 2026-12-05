# Roadmap

Cities is a city population calculator for worldbuilders, at cities.eurth.org from 13 December 2026 (door 4 of Eurth's advent calendar): give it a population and an urbanisation, and it sizes a country's largest cities by the rank-size rule. It is the web version of Orioni's city population calculator, a Google Sheet.

Three parts: what comes next, what each release added (newest first), and what's not planned.

## Where to pick up

A new session starts here. Read `CLAUDE.md` (the brief) and `node_modules/@eurth/style/HANDBOOK.md` first; the handbook wins on everything shared.

The tool is built: engine, data, content and site, to the handbook as of @eurth/style 1.11 (checked on 28 November 2026). `npm run check && npm run build && npm test && npm run axe && npm run smoke` is the gate; use Node 22.23.4 or later (on Orioni's Mac: `export PATH=/opt/homebrew/bin:$PATH` for Node 26). The handbook moves: before changing anything, read it again and compare the starter in eurth-org/eurth-style, because the "Adopted" checks keep CI red until a tool has built what only it can build. What is left is in "Next", in order.

## Next

- **The launch holds its own door (5 December 2026).** GitHub starts scheduled runs hours late, so `launch.yml` is now scheduled every half hour from noon on 11 December to noon on 13 December, and the suite's doorkeeper (`@eurth/style` 1.16.0) lets the first run that arrives hold the door and open it at 00:00 on the minute. Nothing to do by hand on the night. Still to do once: a rehearsal, `gh workflow run launch.yml -f rehearsal=+4`, which walks the whole path with a pretend door and deploys nothing.
1. **Launch, 13 December 2026.** The launch workflow starts at 22:30 UTC on 12 December and deploys at 00:00 Brussels time. If it hasn't started by 22:45 UTC, run it by hand. Afterwards: delete `.github/workflows/launch.yml`, check the live site, and submit the sitemap in Search Console.
2. **See the wikitext render on IIWiki once.** The export now follows IIWiki's `{{Largest cities}}` template as its documentation lays it out (Orioni pasted it on 28 November 2026): the same parameters in the same order, `kind` set to "cities", `class` left empty, pictures for the first four cities only. It has not been pasted into a real IIWiki page yet.
3. **Spot-check the guide's city figures** in the Primate cities and "break the pattern" sections against the census pages behind source 11: they were gathered by a research pass and rounded on purpose ("about eight times"), but not each read by hand.
4. **The profile's extra fields.** [eurth-org/eurth-profile#1](https://github.com/eurth-org/eurth-profile/pull/1) proposes `cities.population`, `cities.largestShare` and `cities.exponent`. Cities writes and reads them already (unknown keys are valid), and works without them; once merged, nothing here needs to change.
5. **Read a Names link directly**, once Names has published its link format. For now: paste a list, or load the profile file.
6. **A real hand-off to Card.** "On to the country card" appears once Card's door has opened and is only a link; Card reads the profile file.
7. **Primacy as its own setting.** Let the second city's size be set apart from the rule (city 2 = a share of city 1, the rest following rank-size from there). Today the Primate city preset raises the rank-size number to 1.3 instead.

Ideas for later:

- A log-log chart of the cities beside the table, with a real country to compare.
- "Start from a real country": the World Bank's numbers for population, urbanisation and the largest city's share (`stateFromCountry()` is written and tested; it needs the data in the browser, about 30 KB).
- Round to "wiki numbers" (2,416,000) as an option, and a little noise so the list doesn't look calculated.
- Regions: split the cities over a country's provinces.
- A capital outside the list (a small, purpose-built capital).
- The picture in a tall layout of its own for the story and pin sizes, where it is now the wide picture centred on a Night ground.

## 28 November 2026: built, waiting for its door (0.1.0)

The first version. Not deployed anywhere until 13 December.

- **The calculator:** total population, urbanisation, and three settings that start as Orioni's sheet has them (the largest city at 28% of the urban population, a rank-size number of 1.0, ten cities, up to 50). The urban population, a table of cities with a bar, population and share for each, and what share of the townsfolk the listed cities hold. It matches the sheet to the person: 18,361,225 people at 47% give 8,629,776 townsfolk and cities of 2,416,337, 1,208,169, 805,446 … 241,634.
- **Presets:** Primate city (40%, with the rank-size number at 1.3 so ten cities fit), Typical (28%) and Balanced country (15%), each with real countries beside it.
- **Names and capital:** every city's name can be typed in the table, filled from a pasted list, or taken from the profile's place names. The capital is the largest city until you choose another.
- **Numbers typed your way:** "18.4 million", "18.361.225", "47,5".
- **Hints from the real world:** what kind of country an urbanisation suits, and which real country has a largest city of about that share.
- **Plain notes:** when the listed cities would hold more people than live in towns, how many cities fit; where the other town dwellers live.
- **Save & share:** the link, which holds the whole calculation in a readable, versioned query string; the picture; a written description; Markdown; and the suite's share window.
- **Export:** the cities as text, to read, copy or download: Markdown for the forum, wikitext (IIWiki's `{{Largest cities}}` template filled in for the first 20 cities, laid out as its documentation has it), a plain sortable wiki table with all of them, and CSV.
- **The picture:** a bar chart of the cities, to download as SVG, or as PNG or WebP in the suite's six sizes.
- **Random:** a country out of the hat, with invented names; it asks before replacing your work.
- **The profile file:** loads a nation and saves the `cities` section (inputs, settings, named cities), leaving every other section as it was.
- **Six example countries** on a page of their own, one of each kind: by the sheet, a primate port, a federation of equals, a realm before industry, a planned capital, a city-state. Each opens in the calculator.
- **The guide:** the rank-size rule and Zipf's law, how big the largest city is, primate cities, urbanisation by era and by region, and the countries that break the pattern, with 23 sources and eight pictures that open in the calculator. **The glossary:** 30 terms, eight with a picture.
- **About, in its own words** (2 December 2026): the About window that @eurth/style 1.15 puts on every page now says what Cities does in two paragraphs written for it (`about` in `eurth.config.mjs`), where the search description stood in before. Cities has no keyboard shortcuts of its own, so it lists none.
- **A mark of its own:** three towers in rank-size proportion (one, a half, a third), the Eurth yurt on the tallest. It is the favicon, the home-screen icon and the mark on the sharing image.
- **Real countries:** a snapshot of 153 countries from the World Bank, refreshed with `npm run data`. Tests hold the guide's figures to it.
- **Signature touch:** the bars grow from the left, largest first. **Easter egg:** an urbanisation of 100%.
- **The kit:** Astro with one Svelte component on the shared shell of @eurth/style; Cloudflare Workers static assets; the suite's checks for contrast, security headers, privacy, launch secrecy, pages and adoption; axe on every page; the smoke test in real Chrome; a launch workflow for door 4 of the advent calendar.

## Not planned

- **Storing designs in the browser or on a server.** A country's cities live in their link and in the profile file; nothing else is kept.
- **Maps.** Where the cities are is the map's business, not the calculator's.
- **Changing the sheet's sums.** The defaults stay exactly Orioni's method; anything new is a setting that starts switched off.
