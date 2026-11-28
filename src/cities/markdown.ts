/**
 * The cities as Markdown, for a post on the Eurth forum or any wiki that takes it: a heading,
 * the summary, the cities as a table, and the link that brings the calculation back. Names a
 * visitor typed are written literally, so nothing of theirs can turn into markup.
 */
import { markdownTable, markdownText } from '@eurth/style';
import { calculate, type Result } from './calc';
import { chartTitle } from './chart';
import { summary } from './describe';
import { formatNumber, formatPercent } from './format';
import type { CitiesState } from './model';

export function toMarkdown(state: CitiesState, result: Result, link?: string): string {
  // The sentences are ours; the names in them are the visitor's, so only the names are escaped.
  // (markdownTable escapes its own cells.)
  const literal = { ...state, nation: markdownText(state.nation), names: state.names.map((name) => markdownText(name)) };
  const inWords = calculate(literal);
  const rows = result.cities.map((city) => [city.rank, city.capital ? `${city.label} (capital)` : city.label, formatNumber(city.population), formatPercent(city.share, 1)]);
  return [
    `## ${chartTitle(literal, inWords)}`,
    '',
    summary(literal, inWords),
    '',
    markdownTable(['Rank', 'City', 'Population', 'Share of urban population'], rows),
    '',
    ...(!result.overfull && result.restPopulation > 0 ? [`The other ${formatNumber(result.restPopulation)} town dwellers live in smaller cities and towns.`, ''] : []),
    link ? `Sized with [Cities, by Eurth](${link}): open the link to change the numbers.` : 'Sized with Cities, by Eurth.',
    '',
  ].join('\n');
}
