// The pieces added for the site: the picture, the guide's HTML, and the hints under the boxes.
import { describe, expect, it } from 'vitest';
import { calculate } from '../src/cities/calc';
import { barsArt, CHART_HEIGHT, CHART_ROWS, CHART_WIDTH, chartSvg, chartTitle, type ChartColors } from '../src/cities/chart';
import { describe as inWords } from '../src/cities/describe';
import { exampleState, type CitiesState } from '../src/cities/model';
import { commonName, COUNTRIES, nearestHint, shareHints } from '../src/cities/world';
import { eraHint } from '../src/content/eras';
import { dressGuide } from '../src/content/guide';

const state = (changes: Partial<CitiesState> = {}): CitiesState => ({ ...exampleState(), ...changes });
const colors: ChartColors = { surface: '#002b36', raised: '#0d353f', ink: '#fcf6e1', muted: '#bac1b5', bar: '#2698d4', line: '#193f47' };
const fonts = { sans: 'system-ui, Arial, sans-serif', mono: 'ui-monospace, Menlo, monospace' };
const draw = (s: CitiesState): string => chartSvg(s, calculate(s), colors, fonts);

describe('the picture', () => {
  it('is an SVG in the link-preview shape that carries everything it shows', () => {
    const svg = draw(state());
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 1200 630" width="1200" height="630"/);
    expect([CHART_WIDTH, CHART_HEIGHT]).toEqual([1200, 630]);
    expect(svg).not.toMatch(/<image|<script|<foreignObject|href=|url\(|@import|<style/);
    expect(svg.trimEnd().endsWith('</svg>')).toBe(true);
  });

  it('shows the title, the urban population, every city and its population', () => {
    const svg = draw(state());
    expect(svg).toContain("Teland's ten largest cities");
    expect(svg).toContain('urban population 8,629,776');
    for (const name of exampleState().names) expect(svg).toContain(`>${name}`);
    for (const figure of ['2,416,337', '1,208,169', '805,446', '241,634']) expect(svg).toContain(figure);
    expect(svg).toContain('The ten largest cities hold 82% of the urban population.');
    expect(svg).toContain('cities.eurth.org');
  });

  it('its description is the written one', () => {
    const s = state();
    expect(draw(s)).toContain(`aria-label="${inWords(s, calculate(s))}"`);
  });

  it('marks the capital in words, not by colour alone', () => {
    expect(draw(state())).toContain('Selunna (capital)');
    const moved = draw(state({ capital: 3 }));
    expect(moved).toContain('Korrasu (capital)');
    expect(moved).not.toContain('Selunna (capital)');
  });

  it('draws bars in proportion: the second half the first', () => {
    const widths = [...draw(state()).matchAll(/<rect x="\d+" y="\d+" width="(\d+)" height="\d+" rx="2"/g)].map((found) => Number(found[1]));
    expect(widths).toHaveLength(10);
    expect(widths[1]! / widths[0]!).toBeCloseTo(0.5, 2);
    expect(widths[9]! / widths[0]!).toBeCloseTo(0.1, 2);
  });

  it('keeps every bar clear of its number, in the picture and in the sharing image', () => {
    const clear = (svg: string, glyph: number): void => {
      const bars = [...svg.matchAll(/<rect x="(\d+)" y="\d+" width="(\d+)" height="\d+" rx="2"/g)].map((found) => Number(found[1]) + Number(found[2]));
      const numbers = [...svg.matchAll(/<text x="(\d+)" y="\d+" text-anchor="end" font-family="[^"]*monospace" font-size="(\d+)" fill="#fcf6e1">([\d,]+)<\/text>/g)];
      expect(numbers.length).toBe(bars.length);
      numbers.forEach((found, i) => expect(bars[i]!, `row ${i + 1}`).toBeLessThan(Number(found[1]) - found[3]!.length * Number(found[2]) * glyph));
    };
    for (const s of [state(), state({ population: 1_000_000_000_000, urbanisation: 100, largestShare: 100, count: 3 }), state({ count: 50, largestShare: 15 })]) {
      clear(draw(s), 0.6);
      clear(barsArt(calculate(s), colors, fonts), 0.6);
    }
  });

  it('never lets a name become markup', () => {
    const svg = draw(state({ nation: 'A & "B"', names: ['<script>x</script>', 'Tom & Jerry', '"Quoted"'], count: 3 }));
    expect(svg).not.toContain('<script');
    expect(svg).toContain('Tom &amp; Jerry');
    expect(svg).toContain('&quot;Quoted&quot;');
    expect(svg).toContain('A &amp; &quot;B&quot;');
  });

  it('shows twelve rows at most, and says how many more there are', () => {
    const s = state({ count: 50, largestShare: 15, names: [] });
    const svg = draw(s);
    expect(svg.match(/rx="2"/g)).toHaveLength(CHART_ROWS);
    expect(svg).toContain('and 38 more');
    expect(svg).toContain("Teland's 50 largest cities");
  });

  it('cuts long names to fit', () => {
    const svg = draw(state({ nation: 'N'.repeat(80), names: ['L'.repeat(80)] }));
    expect(svg).toContain('…');
    // The whole name is still in the description; what is drawn is cut.
    expect(svg).not.toMatch(/<text[^>]*>L{40}/);
    expect(svg).not.toMatch(/<text[^>]*>[^<]*N{60}/);
  });

  it('has a title for one city and for no nation', () => {
    const one = state({ count: 1, nation: '' });
    expect(chartTitle(one, calculate(one))).toBe('The largest city');
  });

  it('the sharing image’s art is the bars alone', () => {
    const art = barsArt(calculate(state()), colors, fonts);
    expect(art).toContain('viewBox="0 0 600 520"');
    expect(art.match(/rx="2"/g)).toHaveLength(10);
    expect(art).toContain('Selunna');
  });
});

describe('dressing the guide’s HTML', () => {
  const html = [
    '<p>Zipf said so [3], and others agree [5][6]. See <a href="https://example.org/a?b=1&amp;c=2">this</a> and <a href="/glossary/">the glossary</a>.</p>',
    '<table><thead><tr><th>A</th></tr></thead></table>',
    '<p><code>[7]</code> stays a link too, but <a href="https://example.org/x">a [9] in a link</a> is still text between tags.</p>',
    '<table><tbody><tr><td>[2]</td></tr></tbody></table>',
    '<h2 id="sources">Sources</h2>',
    '<ol>\n<li>One, <a href="https://example.org/one">link</a>.</li>\n<li>Two [not a citation] [1].</li>\n</ol>',
    '<p>After [1].</p>',
  ].join('\n');
  const dressed = dressGuide(html, (href) => `${href}${href.includes('?') ? '&' : '?'}ref=cities.eurth.org`);

  it('turns citations into links to their sources', () => {
    expect(dressed).toContain('so <a class="cite" href="#source-3" aria-label="Source 3">[3]</a>, and');
    expect(dressed).toContain('<a class="cite" href="#source-5" aria-label="Source 5">[5]</a><a class="cite" href="#source-6" aria-label="Source 6">[6]</a>');
  });

  it('gives each source its address, and leaves the sources’ own text alone', () => {
    expect(dressed).toContain('<li id="source-1">One');
    expect(dressed).toContain('<li id="source-2">Two [not a citation] [1].</li>');
    expect(dressed).toContain('<p>After [1].</p>');
  });

  it('sends outbound links through the suite’s ref, and leaves the site’s own alone', () => {
    expect(dressed).toContain('href="https://example.org/a?b=1&amp;c=2&amp;ref=cities.eurth.org"');
    expect(dressed).toContain('href="https://example.org/one?ref=cities.eurth.org"');
    expect(dressed).toContain('<a href="/glossary/">');
  });

  it('puts every table in a box that scrolls and can be reached by keyboard', () => {
    expect(dressed.match(/<div class="eu-scroll" tabindex="0" role="group" aria-label="Table \d">/g)).toEqual([
      '<div class="eu-scroll" tabindex="0" role="group" aria-label="Table 1">',
      '<div class="eu-scroll" tabindex="0" role="group" aria-label="Table 2">',
    ]);
    expect(dressed.match(/<\/table><\/div>/g)).toHaveLength(2);
  });

  it('never touches a tag’s own attributes', () => {
    expect(dressGuide('<p title="[1]">x</p>')).toBe('<p title="[1]">x</p>');
  });

  it('leaves HTML without sources or citations as it was', () => {
    expect(dressGuide('<p>Plain.</p>')).toBe('<p>Plain.</p>');
  });
});

describe('hints under the boxes', () => {
  it('says what kind of country an urbanisation suits', () => {
    expect(eraHint(8)).toBe('Typical of an ancient empire or early kingdom, a medieval realm or an early modern kingdom.');
    expect(eraHint(30)).toBe('Typical of a trading republic or league of cities or an industrialising nation.');
    expect(eraHint(100)).toBe('Typical of a city-state.');
    expect(eraHint(0)).toBe('Nobody in a town at all.');
    expect(eraHint(2)).toBe('Fewer townsfolk than almost any country with towns.');
    expect(eraHint(93)).toBe('More urban than almost any real country short of a city-state.');
  });

  it('calls countries by their everyday names', () => {
    expect(commonName({ name: 'Korea, Rep.' })).toBe('South Korea');
    expect(commonName({ name: 'Egypt, Arab Rep.' })).toBe('Egypt');
    expect(commonName({ name: 'Portugal' })).toBe('Portugal');
    expect(commonName({ name: 'Somewhere, Rep. of' })).toBe('Somewhere');
    for (const c of COUNTRIES) expect(commonName(c), c.name).not.toMatch(/,|\(|Rep\.|PDR|SAR/);
  });

  it('hands the page a short list, and finds the nearest country in it', () => {
    const hints = shareHints();
    expect(hints.length).toBeGreaterThan(100);
    expect(hints.length).toBeLessThan(COUNTRIES.length);
    expect(JSON.stringify(hints).length).toBeLessThan(4000);
    expect(nearestHint(28, hints)?.[1]).toBeCloseTo(28, 0);
    expect(nearestHint(100, hints)?.[1]).toBe(100);
    expect(nearestHint(28, [])).toBeUndefined();
  });
});

// ————— Markdown, Random, and the guide cut into sections —————

import { toMarkdown } from '../src/cities/markdown';
import { cleanState } from '../src/cities/model';
import { randomName, randomNames, randomState } from '../src/cities/random';
import { fromLink, toLink } from '../src/cities/link';
import { notes } from '../src/cities/describe';
import { splitGuide } from '../src/content/guide';

describe('Markdown', () => {
  const s = state({ count: 3 });
  const text = toMarkdown(s, calculate(s), 'https://cities.eurth.org/?v=1');

  it('three cities, in full', () => {
    expect(text).toBe(
      [
        "## Teland's three largest cities",
        '',
        "Of Teland's 18,361,225 people, 47% (8,629,776) live in towns and cities. The largest city, Selunna, has 2,416,337 people, 28% of the urban population. The three largest cities hold 51% of the urban population. The capital is Selunna.",
        '',
        '| Rank | City | Population | Share of urban population |',
        '| --- | --- | --- | --- |',
        // markdownTable writes its cells literally, so brackets and full stops are escaped; they read the same once posted.
        '| 1 | Selunna \\(capital\\) | 2,416,337 | 28\\.0% |',
        '| 2 | Tavelin | 1,208,169 | 14\\.0% |',
        '| 3 | Korrasu | 805,446 | 9\\.3% |',
        '',
        'The other 4,199,824 town dwellers live in smaller cities and towns.',
        '',
        'Sized with [Cities, by Eurth](https://cities.eurth.org/?v=1): open the link to change the numbers.',
        '',
      ].join('\n'),
    );
  });

  it('a name can never become markup', () => {
    const awkward = state({ nation: '*Bold* [x](y)', names: ['| pipe |', '# heading', '<b>tag</b>'], count: 3 });
    const made = toMarkdown(awkward, calculate(awkward));
    expect(made).not.toMatch(/^# heading/m);
    expect(made).not.toContain('[x](y)');
    expect(made).not.toContain('<b>');
    for (const line of made.split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| ---') && !l.startsWith('| Rank'))) {
      expect(line.replace(/\\\|/g, '').split('|')).toHaveLength(6);
    }
  });

  it('ends without a link when there is none', () => {
    expect(toMarkdown(s, calculate(s))).toContain('Sized with Cities, by Eurth.');
  });
});

describe('Random', () => {
  // A roll that walks through its range, so the same tests see many different countries.
  const dice = (seed: number) => {
    let n = seed;
    return () => {
      n = (n * 1664525 + 1013904223) % 4294967296;
      return n / 4294967296;
    };
  };

  it('always gives a country the calculator can show without complaint', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const made = randomState(dice(seed));
      expect(cleanState(made), `seed ${seed}`).toEqual(made);
      const result = calculate(made);
      expect(result.overfull, `seed ${seed}`).toBe(false);
      expect(notes(made, result).some((note) => note.kind === 'problem'), `seed ${seed}`).toBe(false);
      expect(made.names, `seed ${seed}`).toHaveLength(made.count);
      expect(new Set(made.names).size, `seed ${seed}`).toBe(made.count);
      expect(made.nation.length, `seed ${seed}`).toBeGreaterThan(2);
      expect(made.population, `seed ${seed}`).toBeGreaterThanOrEqual(300_000);
      expect(made.capital, `seed ${seed}`).toBeLessThanOrEqual(made.count);
      expect(fromLink(toLink(made)), `seed ${seed}`).toEqual(made);
    }
  });

  it('draws many different countries, a city-state among them now and then', () => {
    const made = Array.from({ length: 400 }, (_, i) => randomState(dice(i + 1)));
    expect(new Set(made.map((c) => c.nation)).size).toBeGreaterThan(150);
    expect(new Set(made.map((c) => c.urbanisation)).size).toBeGreaterThan(40);
    const cityStates = made.filter((c) => c.urbanisation === 100);
    expect(cityStates.length).toBeGreaterThan(0);
    expect(cityStates.length).toBeLessThan(60);
    for (const c of cityStates) expect(c).toMatchObject({ largestShare: 100, count: 1, names: [c.nation] });
  });

  it('makes names that are plain words, and never the same one twice in a list', () => {
    for (let seed = 1; seed <= 200; seed++) expect(randomName(dice(seed))).toMatch(/^([A-Z][a-z]+ )?[A-Z][a-z]+$/);
    expect(new Set(randomNames(50, dice(7))).size).toBe(50);
    // Even a roll that never changes ends with a full list.
    expect(new Set(randomNames(5, () => 0.5)).size).toBe(5);
  });
});

describe('the guide, cut into sections', () => {
  it('cuts at second-level headings and keeps what comes before', () => {
    const { intro, sections } = splitGuide('<p>Intro.</p>\n<h2 id="one">One</h2><p>a</p><h3 id="sub">Sub</h3><p>b</p>\n<h2 id="two">Two <em>more</em></h2><p>c</p>');
    expect(intro).toBe('<p>Intro.</p>\n');
    expect(sections.map(({ id, label }) => [id, label])).toEqual([
      ['one', 'One'],
      ['two', 'Two more'],
    ]);
    expect(sections[0]!.html).toContain('<h3 id="sub">Sub</h3>');
    expect(intro + sections.map((section) => section.html).join('')).toContain('<p>c</p>');
  });

  it('gives a heading without an id one of its own', () => {
    expect(splitGuide("<h2>Zipf's law</h2><p>x</p>").sections[0]).toMatchObject({ id: 'zipfs-law', label: "Zipf's law" });
    expect(splitGuide('<p>No headings.</p>')).toEqual({ intro: '<p>No headings.</p>', sections: [] });
  });
});
