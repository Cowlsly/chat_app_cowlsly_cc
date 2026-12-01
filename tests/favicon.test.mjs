// The page links an SVG favicon that ships in dist/, so browsers stop requesting a missing /favicon.ico (404).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
test('index.html links favicon.svg as an icon', () => {
  assert.match(read('index.html'), /<link\b[^>]*rel="icon"[^>]*href="favicon\.svg"/);
});
test('favicon.svg is a titled SVG on the app background with emerald facets', () => {
  const svg = read('favicon.svg');
  assert.match(svg, /^<svg\b[^>]*viewBox="0 0 64 64"/);
  assert.match(svg, /<title>Cowlsly Chat<\/title>/);
  assert.match(svg, /fill="#07111f"/i);
  assert.match(svg, /#10b981/i);
});
test('the build copies favicon.svg into dist/', () => {
  assert.match(read('scripts/build.mjs'), /'favicon\.svg'/);
});
