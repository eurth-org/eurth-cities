/**
 * The cities as a picture: a bar chart in SVG that carries everything it shows, so it can be
 * copied, downloaded and turned into a PNG. A picture can't use the stylesheet's custom
 * properties, so its colours are handed in as plain values (the page reads them from
 * @eurth/style's tokens). 1200 by 630: the link-preview shape.
 *
 * Text from a link or a file goes in as text, never as markup: every name is escaped.
 */
import type { Result } from './calc';
import { describe, listedSentence } from './describe';
import { formatNumber, numberWord, possessive } from './format';
import type { CitiesState } from './model';

export interface ChartColors {
  /** The ground. */
  surface: string;
  /** The panel the chart stands on. */
  raised: string;
  /** Names and numbers. */
  ink: string;
  /** Ranks and notes. */
  muted: string;
  /** The bars. */
  bar: string;
  /** Hairlines between rows. */
  line: string;
}

export interface ChartFonts {
  sans: string;
  mono: string;
}

export const CHART_WIDTH = 1200;
export const CHART_HEIGHT = 630;

/** The most rows a picture shows; a longer list ends with "and 38 more". */
export const CHART_ROWS = 12;

const xml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A name cut to fit its column, with an ellipsis when cut. */
function fit(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** The rows of bars, drawn inside a box: used by the picture and by the sharing image. */
function rows(result: Result, colors: ChartColors, fonts: ChartFonts, box: { x: number; y: number; width: number; height: number }, shown: number, nameCapital = true): string {
  const cities = result.cities.slice(0, shown);
  const step = box.height / Math.max(cities.length, 1);
  const size = Math.max(15, Math.min(26, Math.round(step * 0.5)));
  const nameWidth = Math.round(box.width * 0.3);
  // Wide enough for the longest number in the monospaced face, so no bar can run into it.
  const longest = Math.max(...cities.map((city) => formatNumber(city.population).length), 1);
  const numberWidth = Math.max(Math.round(box.width * 0.2), Math.ceil(longest * size * 0.64));
  const barX = box.x + 44 + nameWidth;
  const barWidth = box.width - 44 - nameWidth - numberWidth - 16;
  const barHeight = Math.max(8, Math.min(22, Math.round(step * 0.42)));
  const letters = Math.max(8, Math.floor(nameWidth / (size * 0.56)));
  return cities
    .map((city, i) => {
      const middle = box.y + step * i + step / 2;
      const text = Math.round(middle + size * 0.35);
      const label = city.capital && nameCapital ? `${fit(city.label, Math.max(6, letters - 10))} (capital)` : fit(city.label, letters);
      return [
        i > 0 ? `<line x1="${box.x}" x2="${box.x + box.width}" y1="${Math.round(box.y + step * i)}" y2="${Math.round(box.y + step * i)}" stroke="${colors.line}" stroke-width="1"/>` : '',
        `<text x="${box.x + 30}" y="${text}" text-anchor="end" font-family="${xml(fonts.mono)}" font-size="${size}" fill="${colors.muted}">${city.rank}</text>`,
        `<text x="${box.x + 44}" y="${text}" font-family="${xml(fonts.sans)}" font-size="${size}" font-weight="${city.capital ? 700 : 400}" fill="${colors.ink}">${xml(label)}</text>`,
        `<rect x="${barX}" y="${Math.round(middle - barHeight / 2)}" width="${Math.max(2, Math.round(barWidth * city.size))}" height="${barHeight}" rx="2" fill="${colors.bar}"/>`,
        `<text x="${box.x + box.width}" y="${text}" text-anchor="end" font-family="${xml(fonts.mono)}" font-size="${size}" fill="${colors.ink}">${formatNumber(city.population)}</text>`,
      ].join('');
    })
    .join('\n');
}

/** "Teland's ten largest cities", "The ten largest cities". */
export function chartTitle(state: CitiesState, result: Result): string {
  const count = result.cities.length;
  const what = count === 1 ? 'largest city' : `${numberWord(count)} largest cities`;
  return state.nation ? `${possessive(state.nation)} ${what}` : `The ${what}`;
}

/**
 * The picture: a title, the urban population, a row for each city (rank, name, bar and
 * population, the capital in bold and marked in words) and where it was made. Lists longer than twelve
 * end with a line saying how many more there are.
 */
export function chartSvg(state: CitiesState, result: Result, colors: ChartColors, fonts: ChartFonts, { credit = 'cities.eurth.org' }: { credit?: string } = {}): string {
  const shown = Math.min(result.cities.length, CHART_ROWS);
  const more = result.cities.length - shown;
  const foot = [more > 0 ? `and ${formatNumber(more)} more` : '', listedSentence(result)].filter(Boolean).join('  ·  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CHART_WIDTH} ${CHART_HEIGHT}" width="${CHART_WIDTH}" height="${CHART_HEIGHT}" role="img" aria-label="${xml(describe(state, result))}">
<rect width="${CHART_WIDTH}" height="${CHART_HEIGHT}" fill="${colors.surface}"/>
<rect x="32" y="32" width="${CHART_WIDTH - 64}" height="${CHART_HEIGHT - 64}" rx="12" fill="${colors.raised}"/>
<text x="64" y="92" font-family="${xml(fonts.sans)}" font-size="38" font-weight="700" fill="${colors.ink}">${xml(fit(chartTitle(state, result), 46))}</text>
<text x="${CHART_WIDTH - 64}" y="92" text-anchor="end" font-family="${xml(fonts.mono)}" font-size="22" fill="${colors.muted}">urban population ${formatNumber(result.urbanPopulation)}</text>
${rows(result, colors, fonts, { x: 64, y: 122, width: CHART_WIDTH - 128, height: 400 }, shown)}
<text x="64" y="${CHART_HEIGHT - 58}" font-family="${xml(fonts.sans)}" font-size="20" fill="${colors.muted}">${xml(foot)}</text>
<text x="${CHART_WIDTH - 64}" y="${CHART_HEIGHT - 58}" text-anchor="end" font-family="${xml(fonts.mono)}" font-size="20" fill="${colors.muted}">${xml(credit)}</text>
</svg>`;
}

/** The bars alone, with no words but the names: the art on the site's sharing image, which has its own text beside it. */
export function barsArt(result: Result, colors: ChartColors, fonts: ChartFonts): string {
  const shown = Math.min(result.cities.length, 10);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 520" width="600" height="520" aria-hidden="true">
<rect width="600" height="520" rx="12" fill="${colors.raised}"/>
${rows(result, colors, fonts, { x: 28, y: 20, width: 544, height: 480 }, shown, false)}
</svg>`;
}
