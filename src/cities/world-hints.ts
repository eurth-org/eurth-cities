/**
 * The one piece of the real-country data the calculator page needs in the browser: finding the
 * country whose largest city's share is closest to a setting. The page hands it a short list of
 * names and shares (shareHints() in world.ts, at build time), so the whole snapshot stays out of
 * what visitors download.
 */

/** The country in a list of hints whose share is closest to a setting. */
export function nearestHint(largestShare: number, hints: readonly (readonly [string, number])[]): readonly [string, number] | undefined {
  let best: readonly [string, number] | undefined;
  for (const hint of hints) if (!best || Math.abs(hint[1] - largestShare) < Math.abs(best[1] - largestShare)) best = hint;
  return best;
}
