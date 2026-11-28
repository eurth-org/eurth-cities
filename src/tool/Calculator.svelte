<script lang="ts">
  /*
   * The calculator: one Svelte component, drawn as real HTML first and woken up in the browser.
   *   - the sums, the link, the description and every export come from src/cities (plain
   *     TypeScript, tested); this file only shows them and listens;
   *   - the state lives in the link (?v=1&pop=…), read safely on arrival and kept in step after;
   *   - nothing is stored: "save" is a link, a file or the nation's profile;
   *   - settings that belong together share a card, under a heading with an icon and the number
   *     of the step; the result leaves in two cards, "Save & share" and "Export";
   *   - only tokens and eu- classes: no colour, font or spacing of its own.
   * The signature touch: the bars grow from the left, largest first.
   */
  import { faMarkdown, faWikipediaW } from '@fortawesome/free-brands-svg-icons';
  import {
    faChartSimple,
    faCity,
    faFileCsv,
    faFileExport,
    faImage,
    faLandmark,
    faRotateLeft,
    faShareNodes,
    faSignature,
    faTableList,
    faTriangleExclamation,
    faUsers,
  } from '@fortawesome/free-solid-svg-icons';
  import { createProfile, getSection, setSection, type EurthProfile } from '@eurth/profile';
  import ProfileButtons from '@eurth/profile/ProfileButtons.svelte';
  import { PICTURE_SIZES, download, niceWatcher, pictureFilename, svgToPicture, toast } from '@eurth/style';
  import ExportPanel, { type ExportFormat } from '@eurth/style/components/ExportPanel.svelte';
  import Icon from '@eurth/style/components/Icon.svelte';
  import Line from '@eurth/style/components/Line.svelte';
  import RandomButton from '@eurth/style/components/RandomButton.svelte';
  import ShareButtons from '@eurth/style/components/ShareButtons.svelte';
  import { lineArrowRight, lineDownloadOutline } from '@eurth/style/line';
  import { onMount } from 'svelte';
  import { calculate } from '../cities/calc';
  import { chartSvg, chartTitle, type ChartColors, type ChartFonts } from '../cities/chart';
  import { csvFileName, toCsv } from '../cities/csv';
  import { describe, listedSentence, notes, ruleSentence, summary } from '../cities/describe';
  import { formatDecimal, formatNumber, formatPercent, parseDecimal, parsePopulation } from '../cities/format';
  import { fromQuery, toLink, toQuery } from '../cities/link';
  import { toMarkdown } from '../cities/markdown';
  import { LIMITS, cleanState, exampleState, placeholderName, type CitiesState } from '../cities/model';
  import { fillNames, parseNameList, unnamedCount } from '../cities/names';
  import { SHARE_PRESETS, applyPreset, presetFor } from '../cities/presets';
  import { fromProfile, toSection } from '../cities/profile';
  import { randomState } from '../cities/random';
  import { TEMPLATE_MAX, citiesWikitable, largestCitiesTemplate } from '../cities/wikitext';
  import { nearestHint } from '../cities/world-hints';
  import { eraHint } from '../content/eras';
  import NumberField from './NumberField.svelte';

  // Passed in by the page: browser code never imports eurth.config.mjs (see the note there).
  let {
    siteName,
    siteUrl,
    host,
    namesUrl,
    cardUrl,
    colors,
    fonts,
    hints,
  }: {
    siteName: string;
    siteUrl: string;
    host: string;
    /** Where Names lives, once its door has opened; before then, nothing. */
    namesUrl?: string;
    /** Where Card lives, once its door has opened. */
    cardUrl?: string;
    /** The picture's colours and fonts, as plain values from the tokens. */
    colors: ChartColors;
    fonts: ChartFonts;
    /** Real countries and their largest city's share, for the hint under that setting. */
    hints: readonly (readonly [string, number])[];
  } = $props();

  // What the visitor is typing, as typed; `tidy` is the same thing cleaned, and everything shown is worked out from that.
  let country = $state<CitiesState>(exampleState());
  let profile = $state<EurthProfile | null>(null);
  let ready = $state(false);
  let replay = $state(0);
  let pasted = $state('');
  let pictureSize = $state<(typeof PICTURE_SIZES)[number]['id']>('preview');
  let urbanBox: HTMLInputElement | undefined = $state();

  const tidy = $derived(cleanState(country));
  const result = $derived(calculate(tidy));
  const said = $derived(notes(tidy, result));
  const description = $derived(describe(tidy, result));
  const title = $derived(chartTitle(tidy, result));
  // Random and Start again only warn when there is something to lose.
  const changed = $derived(JSON.stringify(tidy) !== JSON.stringify(exampleState()));
  // Before the page has loaded there is no address to read: the site's own, then.
  const link = $derived(toLink(tidy, { base: ready ? `${location.origin}${location.pathname}` : `${siteUrl}/` }));
  const svg = $derived(chartSvg(tidy, result, colors, fonts, { credit: host }));
  const picture = $derived(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  const preset = $derived(presetFor(tidy));
  const near = $derived(nearestHint(tidy.largestShare, hints));
  const unnamed = $derived(unnamedCount(tidy));
  const fileName = $derived(csvFileName(tidy).replace(/\.csv$/, ''));

  // The result as text, for the Export card: Markdown first (the forum takes it), then the wiki's two forms and a spreadsheet's.
  const formats: ExportFormat[] = $derived([
    {
      id: 'markdown',
      label: 'Markdown',
      icon: faMarkdown,
      extension: 'md',
      type: 'text/markdown',
      help: 'For a post on the Eurth forum: a summary, the cities as a table, and the link back.',
      make: () => toMarkdown(tidy, result, link),
    },
    {
      id: 'wikitext',
      label: 'Wikitext',
      icon: faWikipediaW,
      extension: 'txt',
      type: 'text/plain',
      help:
        tidy.count > TEMPLATE_MAX
          ? `For IIWiki: the Largest cities template, filled in. It shows ${TEMPLATE_MAX} cities at most, so the rest are left out; the wiki table has them all.`
          : 'For IIWiki: the Largest cities template, filled in. Paste it into your country\'s page, then add the regions and pictures there.',
      make: () => largestCitiesTemplate(tidy, result, { link }),
    },
    {
      id: 'wikitable',
      label: 'Wiki table',
      icon: faTableList,
      extension: 'txt',
      type: 'text/plain',
      help: 'For any wiki: a plain sortable table with every listed city.',
      make: () => citiesWikitable(tidy, result, { link }),
    },
    {
      id: 'csv',
      label: 'CSV',
      icon: faFileCsv,
      extension: 'csv',
      type: 'text/csv',
      help: 'For a spreadsheet: one row per city. Which is where all this began.',
      make: () => toCsv(tidy, result),
    },
  ]);

  onMount(() => {
    // A link is someone else's input: fromQuery never throws, and cleans and clamps every value.
    const arrived = fromQuery(location.search);
    if (arrived) country = arrived;
    ready = true;
  });

  // The address bar follows the country, so the link can be copied from there too. The example
  // the page opens with has the plain address. (Browsers limit how often the address may change.)
  $effect(() => {
    const query = changed ? `?${toQuery(tidy)}` : '';
    if (!ready) return;
    const timer = setTimeout(() => {
      try {
        history.replaceState(history.state, '', `${location.pathname}${query}`);
      } catch {
        // The link buttons still work.
      }
    }, 250);
    return () => clearTimeout(timer);
  });

  // The suite's wink: "Nice." when a number settles on 69.
  const watch = niceWatcher();
  $effect(() => watch(tidy.urbanisation, () => urbanBox));

  function show(next: CitiesState, message: string) {
    country = next;
    replay += 1;
    toast(message);
  }

  function roll() {
    const next = randomState();
    show(next, next.urbanisation === 100 ? `${next.nation}: a city-state, no less.` : `${next.nation}: ${formatNumber(next.population)} people, ${formatDecimal(next.urbanisation)}% of them in towns.`);
  }

  function rename(rank: number, name: string) {
    while (country.names.length < rank) country.names.push('');
    country.names[rank - 1] = name.slice(0, LIMITS.name);
  }

  function nameFromList(replace: boolean) {
    const pool = parseNameList(pasted);
    if (pool.length === 0) return toast('No names in that list yet. One to a line, or with commas between.');
    const before = unnamedCount(tidy);
    const next = fillNames(tidy, pool, { replace });
    const named = replace ? Math.min(pool.length, tidy.count) : before - unnamedCount(next);
    if (named === 0) return toast('Every city has a name already. "Rename all" starts over from your list.');
    show(next, named === 1 ? 'One city named.' : `${named} cities named.`);
  }

  async function savePicture(asked: 'image/png' | 'image/webp') {
    const size = PICTURE_SIZES.find((entry) => entry.id === pictureSize) ?? PICTURE_SIZES[0];
    const made = await svgToPicture(svg, { width: size.width, height: size.height, type: asked, background: colors.surface, fit: 'contain' });
    // Named for what the browser made: one that can't make WebP hands back a PNG.
    const file = pictureFilename(`${fileName}-${size.id}`, made, asked);
    download(made, file.filename);
    if (file.note) toast(file.note);
  }

  function loaded(next: EurthProfile) {
    // Read what other tools wrote; never change their sections.
    const reading = fromProfile(next, tidy);
    if (!reading) return toast("That file isn't a nation profile. Pick one that ends in .eurth.json.");
    profile = next;
    const nation = reading.state.nation || 'Your nation';
    const cities = getSection(next, 'cities');
    show(
      reading.state,
      reading.hadSection && cities
        ? `${nation} is loaded, cities and all.`
        : reading.namesFilled > 0
          ? `${nation} is loaded: ${reading.namesFilled} ${reading.namesFilled === 1 ? 'city' : 'cities'} named from its own names.`
          : `${nation} is loaded. It had no cities yet, so here they are.`,
    );
  }

  // What "Save profile" writes: this tool's own section, "cities", and nothing else. Every
  // other section of a loaded profile stays exactly as it was.
  const saved = $derived(setSection(profile ?? createProfile(tidy.nation), 'cities', toSection(tidy, { base: `${siteUrl}/` })));
</script>

<div class="calculator">
  <form class="controls" onsubmit={(event) => event.preventDefault()}>
    <div class="eu-row">
      <RandomButton onrandom={roll} guard={changed} what="country" />
      <button
        type="button"
        class={['eu-btn', changed && 'eu-btn--risky']}
        data-click="spin"
        data-tip={changed ? 'Clears your country and goes back to Teland' : undefined}
        disabled={!changed}
        onclick={() => show(exampleState(), 'Back to Teland.')}
      >
        <Icon icon={faRotateLeft} /> Start again
      </button>
      <a class="eu-btn" href="/examples/">Examples <Line icon={lineArrowRight} /></a>
    </div>

    <section class="eu-card" aria-labelledby="people-title">
      <h2 class="eu-card-title" id="people-title"><span class="eu-step">1</span><Icon icon={faUsers} /> The people</h2>

      <label class="eu-field">
        <span class="eu-label">Nation</span>
        <input class="eu-input" bind:value={country.nation} maxlength={LIMITS.name} autocomplete="off" placeholder="Your nation" />
      </label>

      <NumberField
        id="population"
        label="Total population"
        bind:value={country.population}
        parse={parsePopulation}
        format={formatNumber}
        min={LIMITS.population.min}
        max={LIMITS.population.max}
        whole
        inputmode="text"
        help="Everyone, town and country: 18,361,225 or 18.4 million."
        problem="That isn't a number of people. Try 18,361,225 or 18.4 million."
      />

      <NumberField
        id="urbanisation"
        label="Urbanisation (%)"
        bind:value={country.urbanisation}
        bind:element={urbanBox}
        parse={parseDecimal}
        format={(value) => formatDecimal(value)}
        min={LIMITS.urbanisation.min}
        max={LIMITS.urbanisation.max}
        help={`The share of people who live in towns and cities. ${eraHint(tidy.urbanisation)}`}
        problem="Urbanisation is a percentage, from 0 to 100."
      />
    </section>

    <section class="eu-card" aria-labelledby="shape-title">
      <h2 class="eu-card-title" id="shape-title"><span class="eu-step">2</span><Icon icon={faChartSimple} /> The shape</h2>

      <fieldset class="presets">
        <legend class="eu-label">Kind of country</legend>
        <div class="eu-row">
          {#each SHARE_PRESETS as option (option.id)}
            <button type="button" class="eu-btn" aria-pressed={preset?.id === option.id} onclick={() => show(applyPreset(tidy, option), option.blurb)}>
              {option.name}
            </button>
          {/each}
        </div>
        <p class="eu-help">{preset ? preset.blurb : 'Your own settings. The three buttons set the first two numbers below.'}</p>
      </fieldset>

      <div class="settings">
        <NumberField
          id="largest"
          label="Largest city (%)"
          bind:value={country.largestShare}
          parse={parseDecimal}
          format={(value) => formatDecimal(value)}
          min={LIMITS.largestShare.min}
          max={LIMITS.largestShare.max}
          help={near ? `About where ${near[0]} is (${Math.round(near[1])}%).` : ''}
          problem="A percentage, from 0.1 to 100."
        />
        <NumberField
          id="exponent"
          label="Rank-size"
          bind:value={country.exponent}
          parse={parseDecimal}
          format={(value) => value.toFixed(value === Math.round(value * 10) / 10 ? 1 : 2)}
          min={LIMITS.exponent.min}
          max={LIMITS.exponent.max}
          help="The rank-size number: 1.0 is the plain rule."
          problem="A number from 0 to 3."
        />
        <NumberField
          id="count"
          label="Cities"
          bind:value={country.count}
          parse={parseDecimal}
          format={(value) => String(value)}
          min={LIMITS.count.min}
          max={LIMITS.count.max}
          whole
          inputmode="numeric"
          help="How many to list, from 1 to 50."
          problem="A whole number from 1 to 50."
        />
      </div>

      <p class="eu-help">{ruleSentence(tidy)} Based on <a href="/guide/">Orioni's city population calculator</a>.</p>
    </section>

  </form>

  <div class="results">
    <section class="eu-card" aria-labelledby="result-title">
      <div class="eu-row top">
        <h2 class="eu-card-title" id="result-title"><Icon icon={faCity} /> {title}</h2>
        <p>Urban population <strong class="eu-data">{formatNumber(result.urbanPopulation)}</strong></p>
      </div>

      <div class="eu-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">City</th>
              <th scope="col" class="size">Size</th>
              <th scope="col" class="number">Population</th>
              <th scope="col" class="number share">Share</th>
              <th scope="col"><span class="eu-visually-hidden">Capital</span></th>
            </tr>
          </thead>
          <tbody>
            {#each result.cities as city (city.rank)}
              <tr>
                <td class="eu-data rank">{city.rank}</td>
                <td>
                  <input
                    class="eu-input name"
                    value={country.names[city.rank - 1] ?? ''}
                    oninput={(event) => rename(city.rank, event.currentTarget.value)}
                    placeholder={placeholderName(city.rank)}
                    maxlength={LIMITS.name}
                    autocomplete="off"
                    spellcheck="false"
                    aria-label="Name of city {city.rank}"
                  />
                </td>
                <td class="size" aria-hidden="true">
                  {#key replay}
                    <span class="bar" style:--size={city.size} style:--wait="{Math.min(city.rank - 1, 8) * 22}ms"></span>
                  {/key}
                </td>
                <td class="eu-data number">{formatNumber(city.population)}<span class="share-under">{formatPercent(city.share, 1)}</span></td>
                <td class="eu-data number share">{formatPercent(city.share, 1)}</td>
                <td class="mark">{#if city.capital}<span class="capital"><Icon icon={faLandmark} /> <span class="word">Capital</span></span>{/if}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <div class="eu-stack said" role="status">
        <p>{listedSentence(result)}</p>
        {#each said as note (note.id)}
          {#if note.kind === 'problem'}
            <p class="eu-error"><Icon icon={faTriangleExclamation} /> {note.text}</p>
          {:else if note.kind === 'aside'}
            <p><Icon icon={faCity} /> {note.text}</p>
          {:else}
            <p class="eu-muted">{note.text}</p>
          {/if}
        {/each}
      </div>
    </section>

    <section class="eu-card" aria-labelledby="names-title">
      <h2 class="eu-card-title" id="names-title">
        <span class="eu-step">3</span><Icon icon={faSignature} /> The names
        {#if unnamed > 0}<span class="eu-count">{unnamed} unnamed</span>{/if}
      </h2>

      <label class="eu-field">
        <span class="eu-label">Capital</span>
        <select class="eu-select" value={tidy.capital} onchange={(event) => (country.capital = Number(event.currentTarget.value))}>
          {#each result.cities as city (city.rank)}
            <option value={city.rank}>{city.rank}. {city.label}</option>
          {/each}
        </select>
        <span class="eu-help">The largest city, unless you say otherwise.</span>
      </label>

      <label class="eu-field">
        <span class="eu-label">A list of names</span>
        <textarea class="eu-textarea" rows="3" bind:value={pasted} autocomplete="off" spellcheck="false" aria-describedby="names-help"></textarea>
        <span class="eu-help" id="names-help">
          Type names straight into the table, or paste a list here: one to a line, or with commas between. Loading a profile names the cities from the nation's
          own place names.
          {#if namesUrl}<a href={namesUrl} data-same-tab>Names</a> makes names in your nation's own sound.{/if}
        </span>
      </label>
      <div class="eu-row">
        <button type="button" class="eu-btn" onclick={() => nameFromList(false)}>Name the unnamed</button>
        <button type="button" class="eu-btn" onclick={() => nameFromList(true)}>Rename all</button>
      </div>
    </section>

    <section class="eu-card" aria-labelledby="picture-title">
      <h2 class="eu-card-title" id="picture-title"><Icon icon={faImage} /> As a picture</h2>
      <img class="picture" src={picture} alt={description} width="1200" height="630" loading="lazy" />
      <!-- The picture itself, to keep: beside the picture. -->
      <div class="eu-row">
        <span class="eu-help">Download as</span>
        <button type="button" class="eu-btn" data-click="bounce" onclick={() => download(svg, `${fileName}.svg`, 'image/svg+xml')}><Line icon={lineDownloadOutline} /> SVG</button>
        <button type="button" class="eu-btn" data-click="bounce" onclick={() => savePicture('image/png')}><Line icon={lineDownloadOutline} /> PNG</button>
        <button type="button" class="eu-btn" data-click="bounce" onclick={() => savePicture('image/webp')}><Line icon={lineDownloadOutline} /> WebP</button>
        <label class="eu-field size-choice">
          <span class="eu-visually-hidden">Size of the PNG or WebP</span>
          <select class="eu-select" bind:value={pictureSize}>
            {#each PICTURE_SIZES as size (size.id)}
              <option value={size.id}>{size.name}, {size.width} × {size.height}</option>
            {/each}
          </select>
        </label>
      </div>
    </section>

    <!-- Two cards, as in Governmint: "Save & share" keeps the result or passes it on; "Export"
         hands it over as text, in the formats other places take. -->
    <section class="eu-card" aria-labelledby="share-title">
      <h2 class="eu-card-title" id="share-title"><Icon icon={faShareNodes} /> Save &amp; share</h2>
      <ShareButtons
        url={link}
        {title}
        text={`${summary(tidy, result)} Sized with ${siteName}, by Eurth.`}
        forumBody={toMarkdown(tidy, result, link)}
        description={() => description}
        markdown={() => toMarkdown(tidy, result, link)}
        picture={() => svgToPicture(svg, { width: 1200, height: 630 })}
        heading={tidy.nation ? `Share ${tidy.nation}'s cities` : 'Share these cities'}
        said={{ link: 'Link copied: the whole country is in it.', description: 'Description copied, city by city.' }}
      >
        <ProfileButtons profile={saved} onload={loaded} onerror={(errors) => toast(errors[0]?.message ?? "That file isn't a nation profile. Pick one that ends in .eurth.json.")} />
      </ShareButtons>
      <p class="eu-help">
        The link holds the whole calculation, names included, so it brings these cities back exactly. The profile file carries your nation from one Eurth tool to
        the next. Nothing is kept in this browser.
      </p>
      {#if cardUrl}<p><a class="eu-btn" href={cardUrl} data-same-tab>On to the country card <Line icon={lineArrowRight} /></a></p>{/if}
    </section>

    <section class="eu-card" aria-labelledby="export-title">
      <h2 class="eu-card-title" id="export-title"><Icon icon={faFileExport} /> Export</h2>
      <ExportPanel name={fileName} {formats} />
    </section>
  </div>
</div>

<style>
  .calculator {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
    gap: var(--space-6);
    align-items: start;
  }

  .controls,
  .results {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
  }

  .presets {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    border: 0;
  }

  .settings {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-3);
    align-items: start;
  }

  .top {
    justify-content: space-between;
    align-items: baseline;
  }

  .top p,
  .said p {
    margin: 0;
  }

  .said {
    gap: var(--space-2);
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font: var(--type-body-sm);
  }

  th {
    padding: 0 var(--space-2) var(--space-2);
    color: var(--ink-muted);
    font: var(--type-label);
    text-align: left;
    white-space: nowrap;
  }

  td {
    padding: var(--space-2);
    border-top: 1px solid var(--line);
    vertical-align: middle;
  }

  th:first-child,
  td:first-child {
    padding-left: 0;
  }

  th:last-child,
  td:last-child {
    padding-right: 0;
  }

  .rank {
    color: var(--ink-muted);
  }

  .number {
    text-align: right;
    white-space: nowrap;
  }

  .name {
    width: 100%;
    min-width: calc(var(--space-16) * 1.5);
  }

  .mark {
    white-space: nowrap;
  }

  .capital {
    font: var(--type-label);
  }

  .size {
    width: 20%;
    min-width: var(--space-12);
  }

  /* On a phone the share moves under the population, so the table fits without scrolling. */
  .share-under {
    display: none;
    color: var(--ink-muted);
  }

  /* The bars grow from the left, largest first: under half a second from first to last. */
  .bar {
    display: block;
    width: max(calc(var(--size) * 100%), var(--space-1));
    height: var(--space-4);
    border-radius: var(--radius-sm);
    background: var(--accent-fill);
    transform-origin: left center;
    animation: grow 300ms ease-out var(--wait) backwards;
    transition: width 200ms ease-out;
  }

  @keyframes grow {
    from {
      transform: scaleX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .bar {
      animation: none;
      transition: none;
    }
  }

  :global(html[data-motion='still']) .bar {
    animation: none;
    transition: none;
  }

  .picture {
    display: block;
    width: 100%;
    height: auto;
    border-radius: var(--radius-md);
  }

  .size-choice {
    flex: 1 1 var(--space-16);
  }

  /* Two columns only where the table has room beside the settings. In one column the cards
     already run in the order they are used: the people, the shape, the cities, their names,
     then the ways to take them away. */
  @media (max-width: 1160px) {
    .calculator {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 640px) {
    .settings {
      grid-template-columns: minmax(0, 1fr);
    }

    td,
    th {
      padding-left: var(--space-1);
      padding-right: var(--space-1);
    }

    .share {
      display: none;
    }

    /* The icon stays; the word is kept for screen readers. */
    .word {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .share-under {
      display: block;
    }

    .name {
      min-width: calc(var(--space-16) * 1.5);
    }

    .size {
      width: 22%;
      min-width: var(--space-8);
    }
  }
</style>
