/**
 * Reading the guide (guide.md) without a Markdown library: its front matter, its headings and
 * its sources, for the page's table of contents, its structured data and the tests. The page
 * itself renders the Markdown with Astro.
 */
export interface GuideMeta {
  title: string;
  description: string;
  /** The day the guide was last changed, as YYYY-MM-DD. */
  updated: string;
}

export interface GuideHeading {
  level: 2 | 3;
  text: string;
  /** The heading's address on the page: /guide#primate-cities. */
  id: string;
}

/** A heading's address: lower case, words joined by hyphens. */
export function headingId(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** The guide split into its front matter and its text. */
export function parseGuide(markdown: string): { meta: GuideMeta; body: string } {
  const found = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(markdown);
  const fields: Record<string, string> = {};
  for (const line of (found?.[1] ?? '').split(/\r?\n/)) {
    const pair = /^([a-z]+):\s*(.*)$/.exec(line);
    if (pair) fields[pair[1] as string] = (pair[2] ?? '').replace(/^"(.*)"$/, '$1');
  }
  return {
    meta: { title: fields.title ?? '', description: fields.description ?? '', updated: fields.updated ?? '' },
    body: found?.[2] ?? markdown,
  };
}

/** The guide's second- and third-level headings, in order. */
export function guideHeadings(body: string): GuideHeading[] {
  const headings: GuideHeading[] = [];
  for (const line of body.split(/\r?\n/)) {
    const found = /^(##|###) (.+)$/.exec(line);
    if (found) headings.push({ level: found[1] === '##' ? 2 : 3, text: (found[2] ?? '').trim(), id: headingId(found[2] ?? '') });
  }
  return headings;
}

/** The numbered sources at the end of the guide, as Markdown, in order. */
export function guideSources(body: string): string[] {
  const at = body.indexOf('\n## Sources');
  if (at < 0) return [];
  return body
    .slice(at)
    .split(/\r?\n/)
    .map((line) => /^\d+\. (.+)$/.exec(line)?.[1])
    .filter((line): line is string => typeof line === 'string');
}

/**
 * What the guide's HTML needs once the Markdown has been turned into it, done at build time so
 * the guide itself stays plain Markdown:
 *
 *   - links to other websites go through `outbound` (the suite adds ?ref=<our host> to them);
 *   - a citation such as [12] becomes a link to source 12, and each source gets an address;
 *   - a table sits in a box that scrolls sideways on a narrow screen and can be reached by keyboard.
 *
 * The HTML is the site's own, made from guide.md: nothing a visitor typed passes through here.
 */
export function dressGuide(html: string, outbound: (href: string) => string = (href) => href): string {
  const at = html.search(/<h2[^>]*>\s*Sources\s*<\/h2>/);
  let text = at < 0 ? html : html.slice(0, at);
  let sources = at < 0 ? '' : html.slice(at);

  // Citations, in running text only: never inside a tag.
  text = text
    .split(/(<[^>]+>)/)
    .map((part) => (part.startsWith('<') ? part : part.replace(/\[(\d{1,3})\]/g, '<a class="cite" href="#source-$1" aria-label="Source $1">[$1]</a>')))
    .join('');

  // Each source in the numbered list gets the address its citations point to.
  let n = 0;
  const list = /<ol[^>]*>[\s\S]*?<\/ol>/.exec(sources);
  if (list) sources = sources.replace(list[0], list[0].replace(/<li>/g, () => `<li id="source-${(n += 1)}">`));

  let tables = 0;
  return (text + sources)
    .replace(/<a href="(https:\/\/[^"]+)"/g, (_, href: string) => `<a href="${outbound(href.replace(/&amp;/g, '&')).replace(/&/g, '&amp;')}"`)
    .replace(/<table>/g, () => `<div class="eu-scroll" tabindex="0" role="group" aria-label="Table ${(tables += 1)}"><table>`)
    .replace(/<\/table>/g, '</table></div>');
}

export interface GuideSection {
  /** The heading's address on the page. */
  id: string;
  /** The heading's words. */
  label: string;
  /** The section's HTML, heading included. */
  html: string;
}

/**
 * The guide's HTML cut at its second-level headings, so the page can set pictures between the
 * sections. `intro` is whatever comes before the first heading.
 */
export function splitGuide(html: string): { intro: string; sections: GuideSection[] } {
  const parts = html.split(/(?=<h2[\s>])/);
  const intro = /^<h2[\s>]/.test(parts[0] ?? '') ? '' : (parts.shift() ?? '');
  const sections = parts.map((part) => {
    const found = /^<h2(?:[^>]*\bid="([^"]*)")?[^>]*>([\s\S]*?)<\/h2>/.exec(part);
    const label = (found?.[2] ?? '').replace(/<[^>]+>/g, '').trim();
    return { id: found?.[1] || headingId(label), label, html: part };
  });
  return { intro, sections };
}
