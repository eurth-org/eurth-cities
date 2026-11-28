// Pictures for the written pages, drawn at build time by the calculator's own code, so they
// always show what the calculator would make. (A file whose name starts with _ is not a page.)
import { resolveColors } from '@eurth/style';
import tokens from '@eurth/style/tokens.json';
import { calculate } from '../cities/calc';
import { chartSvg, type ChartColors, type ChartFonts } from '../cities/chart';
import { describe } from '../cities/describe';
import { toQuery } from '../cities/link';
import { cleanState, exampleState, type CitiesState } from '../cities/model';

// The picture's colours, as plain values from the same tokens the page is drawn with (Night).
const c = resolveColors(tokens, 'dark');
export const colors: ChartColors = { surface: c.surface!, raised: c['surface-raised']!, ink: c.ink!, muted: c['ink-muted']!, bar: c['accent-fill']!, line: c.line! };
export const fonts: ChartFonts = { sans: tokens.type.families.sans, mono: tokens.type.families.mono };

/** A country's cities as a picture, ready for an <img src>. */
export function picture(state: CitiesState, credit = 'cities.eurth.org'): string {
  const tidy = cleanState(state);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(chartSvg(tidy, calculate(tidy), colors, fonts, { credit }))}`;
}

/** What the picture shows, in words: its alt. */
export function alt(state: CitiesState): string {
  const tidy = cleanState(state);
  return describe(tidy, calculate(tidy));
}

/** The address that opens a country in the calculator. */
export function open(state: CitiesState): string {
  const tidy = cleanState(state);
  return JSON.stringify(tidy) === JSON.stringify(exampleState()) ? '/' : `/?${toQuery(tidy)}`;
}
