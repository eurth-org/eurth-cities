/**
 * Random: a country out of the hat, for the Random button. Always a country the calculator can
 * show without complaint: every number within its limits, every listed city named, and never
 * more people in the cities than live in towns.
 *
 * The names are made from a small set of soft syllables, so a country's cities sound as if they
 * belong to one invented language.
 */
import { citiesThatFit } from './calc';
import { cleanState, LIMITS, type CitiesState } from './model';
import { SHARE_PRESETS } from './presets';

/** A number from 0 up to, but not including, 1: Math.random, or a fixed one for tests. */
export type Roll = () => number;

const pick = <T,>(list: readonly T[], roll: Roll): T => list[Math.floor(roll() * list.length)] as T;
const between = (min: number, max: number, roll: Roll): number => min + Math.floor(roll() * (max - min + 1));

const STARTS = ['Sel', 'Tav', 'Kor', 'Mir', 'Os', 'Ven', 'Luk', 'Tes', 'Av', 'Del', 'Har', 'Wyn', 'Bren', 'Cal', 'Dun', 'El', 'Fen', 'Gar', 'Hal', 'Ist', 'Jor', 'Kel', 'Lor', 'Mar', 'Nor', 'Or', 'Pel', 'Quil', 'Ros', 'Sar', 'Thal', 'Ul', 'Val', 'Yar', 'Zel'];
const MIDDLES = ['a', 'e', 'i', 'o', 'u', 'an', 'en', 'in', 'or', 'ar', 'el', 'al', 'ev', 'un', 'is', 'am'];
const ENDS = ['na', 'lin', 'su', 'vad', 'ril', 'ra', 'holm', 'vin', 'dra', 'ris', 'mere', 'holt', 'vane', 'fold', 'row', 'gard', 'wyn', 'eth', 'ora', 'una', 'aris', 'ovar', 'issa', 'ander', 'olin', 'umar', 'esk', 'avel'];
const PORTS = ['Port', 'New', 'Saint', 'Fort', 'Upper', 'Old', 'East', 'West'];

/** One invented place name: "Selavin", "Korholm", now and then "Port Tavunra". */
export function randomName(roll: Roll = Math.random): string {
  const name = `${pick(STARTS, roll)}${roll() < 0.55 ? pick(MIDDLES, roll) : ''}${pick(ENDS, roll)}`;
  return roll() < 0.1 ? `${pick(PORTS, roll)} ${name}` : name;
}

/** So many names, none of them twice. */
export function randomNames(count: number, roll: Roll = Math.random): string[] {
  const names: string[] = [];
  for (let tries = 0; names.length < count && tries < count * 40; tries++) {
    const name = randomName(roll);
    if (!names.includes(name)) names.push(name);
  }
  // A roll that keeps giving the same name (a fixed one, in a test) still ends with a full list.
  while (names.length < count) names.push(`${names[0] ?? 'Selunna'} ${names.length + 1}`);
  return names;
}

/** A population between a few hundred thousand and a few hundred million, rounded as a census estimate is. */
function randomPopulation(roll: Roll): number {
  const exact = 300_000 * Math.pow(800, roll());
  const unit = Math.pow(10, Math.max(0, Math.floor(Math.log10(exact)) - 2));
  return Math.round(exact / unit) * unit;
}

/** The kinds of country Random draws from, with how urban each is: the guide's table, in short. */
const KINDS: readonly (readonly [from: number, to: number])[] = [
  [5, 12],
  [8, 15],
  [20, 35],
  [20, 50],
  [40, 65],
  [45, 85],
  [45, 85],
];

/** A whole country: a name, a population, how urban it is, a shape, a list of named cities and a capital. */
export function randomState(roll: Roll = Math.random): CitiesState {
  const nation = randomName(roll).replace(/^(Port|New|Saint|Fort|Upper|Old|East|West) /, '');
  // Once in a long while: a city-state.
  if (roll() < 0.04) {
    return cleanState({ nation, population: Math.min(randomPopulation(roll), 8_000_000), urbanisation: 100, largestShare: 100, exponent: 1, count: 1, names: [nation], capital: 1 });
  }
  const [from, to] = pick(KINDS, roll);
  const preset = roll() < 0.6 ? pick(SHARE_PRESETS, roll) : undefined;
  const largestShare = preset?.largestShare ?? between(8, 45, roll);
  const exponent = preset?.exponent ?? pick([0.8, 0.9, 1, 1, 1.1, 1.2, 1.3], roll);
  const count = Math.max(LIMITS.count.min, Math.min(between(6, 14, roll), citiesThatFit(largestShare, exponent)));
  return cleanState({
    nation,
    population: randomPopulation(roll),
    urbanisation: between(from, to, roll),
    largestShare,
    exponent,
    count,
    names: randomNames(count, roll),
    // The capital is usually the largest city; now and then it is another.
    capital: roll() < 0.85 ? 1 : between(1, Math.min(count, 8), roll),
  });
}
