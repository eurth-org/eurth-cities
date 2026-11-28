// Makes the pictures that aren't drawn by hand, with the Chrome on this machine: the favicon,
// the home-screen icons and the sharing image. Run it after changing the sharing image, and
// commit what it writes to public/:  npm run images
import { resolveColors } from '@eurth/style';
import { makeImages, sharingImage } from '@eurth/style/images';
import tokens from '@eurth/style/tokens.json' with { type: 'json' };
import { createServer } from 'vite';
import { site } from '../eurth.config.mjs';

// The picture on the sharing image comes from the same code as the site (Vite reads TypeScript).
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { calculate } = await vite.ssrLoadModule('/src/cities/calc.ts');
  const { barsArt } = await vite.ssrLoadModule('/src/cities/chart.ts');
  const { exampleState } = await vite.ssrLoadModule('/src/cities/model.ts');
  const c = resolveColors(tokens, 'dark');
  const colors = { surface: c.surface, raised: c['surface-raised'], ink: c.ink, muted: c['ink-muted'], bar: c['accent-fill'], line: c.line };
  const fonts = { sans: tokens.type.families.sans, mono: tokens.type.families.mono };
  const art = barsArt(calculate(exampleState()), colors, fonts);
  const made = await makeImages({ sharing: [{ file: 'og.png', html: sharingImage({ site, art }) }] });
  console.log(`Made ${made.map((file) => `public/${file}`).join(', ')}`);
} finally {
  await vite.close();
}
