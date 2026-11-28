/**
 * The cities as wikitext, to paste into a wiki such as IIWiki.
 *
 * largestCitiesTemplate writes a call to IIWiki's {{Largest cities}} template, laid out as that
 * template's own documentation lays it out: the settings first (name, class, country, kind,
 * stat_ref, list_by_pop, div_name, div_link), then the largest city on lines of its own, then
 * one line per city. The template shows 20 cities at most, so longer lists are cut there, and
 * it has room for a picture (img_1 to img_4) of the first four only.
 *
 * What Cities can't know is left empty to fill in on the wiki: the regions (div_name, div_1 …),
 * the pictures, and the link to a list of cities (list_by_pop). "class" is left empty too; the
 * template's notes say it can be set to "nav" for its other colours.
 *
 * citiesWikitable writes a plain sortable table with every listed city, for wikis without the
 * template and for lists longer than 20.
 */
import type { Result } from './calc';
import { formatNumber, formatPercent } from './format';
import type { CitiesState } from './model';

/** How many cities {{Largest cities}} can show. */
export const TEMPLATE_MAX = 20;

/** A name that can't break out of a template or a table cell: no brackets, braces or pipes. */
export function wikiSafe(text: string): string {
  return text
    .replace(/[[\]{}|]/g, ' ')
    .replace(/'{2,}/g, "'")
    .replace(/~{3,}/g, '~')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface WikitextOptions {
  /** The link that brings the calculation back, cited as the source of the figures. */
  link?: string;
}

function source(link: string | undefined): string {
  return link ? `[${link} Cities by Eurth], a rank-size estimate` : 'Cities by Eurth, a rank-size estimate';
}

/** How many of the cities {{Largest cities}} has a picture for. */
export const TEMPLATE_PICTURES = 4;

/** A {{Largest cities}} call for the first 20 cities, in the layout of the template's own documentation. */
export function largestCitiesTemplate(state: CitiesState, result: Result, { link }: WikitextOptions = {}): string {
  const nation = wikiSafe(state.nation);
  const cities = result.cities.slice(0, TEMPLATE_MAX);
  const first = cities[0];
  const width = String(cities.length).length;
  const lines = [
    '{{Largest cities',
    `| name        = Largest cities of ${nation || 'the country'}`,
    '| class       = ',
    `| country     = ${nation}`,
    // The title would otherwise say "cities and towns"; these are all cities.
    '| kind        = cities',
    `| stat_ref    = ${source(link)}`,
    '| list_by_pop = ',
    '| div_name    = ',
    '| div_link    = ',
  ];
  if (first) {
    lines.push('', `| city_1      = ${wikiSafe(first.label)}`, '| div_1       = ', `| pop_1       = ${formatNumber(first.population)}`, '| img_1       = ', '');
  }
  for (const city of cities.slice(1)) {
    const n = String(city.rank);
    const pad = ' '.repeat(width - n.length);
    const picture = city.rank <= TEMPLATE_PICTURES ? ` | img_${n}${pad} = ` : '';
    lines.push(`| city_${n}${pad} = ${wikiSafe(city.label)} | div_${n}${pad} = | pop_${n}${pad} = ${formatNumber(city.population)}${picture}`);
  }
  lines.push('}}');
  return lines.map((line) => line.trimEnd()).join('\n');
}

/** A sortable wikitable with every listed city: rank, city, population and share of the urban population. */
export function citiesWikitable(state: CitiesState, result: Result, { link }: WikitextOptions = {}): string {
  const nation = wikiSafe(state.nation);
  const lines = [
    '{| class="wikitable sortable" style="text-align:right"',
    `|+ Largest cities${nation ? ` of ${nation}` : ''}`,
    '! scope="col" | Rank',
    '! scope="col" | City',
    '! scope="col" | Population',
    '! scope="col" | Share of urban population',
  ];
  for (const city of result.cities) {
    lines.push('|-');
    lines.push(`| ${city.rank}`);
    lines.push(`| style="text-align:left" | [[${wikiSafe(city.label)}]]${city.capital ? ' (capital)' : ''}`);
    lines.push(`| ${formatNumber(city.population)}`);
    lines.push(`| ${formatPercent(city.share, 1)}`);
  }
  lines.push('|}');
  lines.push(`<small>Source: ${source(link)}.</small>`);
  return lines.join('\n');
}
