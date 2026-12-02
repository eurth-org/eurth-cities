// What this tool is called and where it lives. Read at build time only: astro.config.mjs, the
// frontmatter of .astro pages, tests and tools/. Never import this from a Svelte component or a
// <script>: it pulls in the list of every Eurth tool, and browser code must not carry that
// (HANDBOOK.md, Launch). Hand the component what it needs as props instead.
import { defineSite } from '@eurth/style/build';

export const site = defineSite({
  // The subdomain, and the tool's id in @eurth/style's tools.json.
  id: 'cities',
  name: 'Cities',
  url: 'https://cities.eurth.org',
  title: 'Cities: free online city population calculator for worldbuilders',
  description: 'A free online city population calculator for worldbuilders: enter a population and how urban it is, and size your largest cities by the rank-size rule. No account needed.',
  tagline: 'How big your cities should be',
  // What the About window says Cities does (HANDBOOK.md, Shell). No `keys`: Cities has no keyboard shortcuts of its own.
  about: [
    "Type a country's total population and how much of it lives in towns, and Cities sizes its largest cities by the rank-size rule: the second is half the first, the third a third. It is Orioni's spreadsheet as a web page, and matches it to the person.",
    'Start from one of six examples, or press Random. Cities says which era an urbanisation suits, which real country has a largest city as dominant as yours, and when the list asks for more townsfolk than there are. Name the cities, choose a capital and export them for the forum, a wiki or a spreadsheet.',
  ],
  pages: [
    { href: '/', label: 'Calculator' },
    { href: '/examples/', label: 'Examples' },
    { href: '/guide/', label: 'Guide' },
    { href: '/glossary/', label: 'Glossary' },
  ],
  repo: 'https://github.com/eurth-org/eurth-cities',
  ogAlt: 'Cities, by Eurth, at cities.eurth.org: its mark, three towers with the Eurth yurt on the tallest, beside a bar chart of the ten largest cities of an invented country, each bar a fraction of the first.',
  category: 'UtilitiesApplication',
  llms: [
    '## What Cities does',
    '',
    'Cities sizes the largest cities of an invented country. The method is Orioni\'s city population calculator: urban population = total population x urbanisation; the largest city = 28% of the urban population; the city of rank n = the largest city / n (the rank-size rule). The 28%, the power of n and the number of cities are settings.',
    '',
    'A calculation lives in its link: /?v=1&pop=<total population>&urban=<urbanisation, per cent>&top=<largest city\'s share of the urban population, per cent>&exp=<rank-size exponent>&n=<number of cities>&cap=<rank of the capital>&nation=<name>&names=<city names joined with ~>.',
  ].join('\n'),
});
