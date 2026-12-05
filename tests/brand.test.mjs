// Brand rule (Shane, 5 Dec 2026): every Cowlsly site shows the Cowlsly Labs logo and uses the
// branding-cowlsly-labs palette (charcoal #17191F, ruby #C90016, mother of pearl #F4EFE8, emerald #00A86B).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const html = read('index.html');

test('the sidebar header shows the Cowlsly Labs logo with alt text and fixed dimensions', () => {
  const row = html.match(/<header class="brand-row">([\s\S]*?)<\/header>/)[1];
  assert.match(row, /<img\b[^>]*class="brand-logo"[^>]*src="assets\/cowlsly-labs-logo\.png"[^>]*alt="Cowlsly Labs"[^>]*width="\d+"[^>]*height="\d+"/);
  assert.doesNotMatch(row, /⚙️/, 'the placeholder emoji mark is replaced by the logo');
  const png = new URL('assets/cowlsly-labs-logo.png', root);
  assert.ok(existsSync(png));
  assert.ok(statSync(png).size < 80_000, 'logo stays small for phones');
});

test('the logo is a recorded, reproducible copy from branding-cowlsly-labs', () => {
  const deps = JSON.parse(read('ui_asset_dependencies.json'));
  const entry = deps.generated_copies.find((g) => g.path === 'assets/cowlsly-labs-logo.png');
  assert.ok(entry, 'ui_asset_dependencies.json lists the logo');
  assert.equal(entry.source_repository, 'Cowlsly-Labs/branding-cowlsly-labs');
  assert.match(entry.source_commit, /^[0-9a-f]{40}$/);
  const sha = createHash('sha256').update(readFileSync(new URL('assets/cowlsly-labs-logo.png', root))).digest('hex');
  assert.equal(entry.sha256, sha);
});

test('brand.css loads last and sets the Cowlsly Labs palette', () => {
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(links.at(-1), 'brand.css');
  const css = read('brand.css');
  for (const [v, hex] of [['--bg', '#17191F'], ['--text', '#F4EFE8'], ['--accent', '#00A86B'], ['--ruby', '#C90016']]) {
    assert.match(css, new RegExp(`${v}:${hex}`, 'i'), `${v} is ${hex}`);
  }
  assert.match(html, /<meta name="theme-color" content="#17191F"/i);
});

test('no cyan, blue or violet accents are left in the brand layer', () => {
  const css = read('brand.css');
  const values = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const old of ['#55d8ff', '#d9a8ff', '#1978a5', '#6b3fa0', '#5ac7ed', '#07111f', '#12345a', '#4f83a5', '85,216,255', '217,168,255']) {
    assert.ok(!values.toLowerCase().includes(old), `brand.css must not use ${old}`);
  }
  // Every old blue/violet literal in the base sheets is overridden by a brand.css rule for the same selector.
  for (const sel of ['.send-btn{', '.message.mine{', 'html,body{', '.chat-row:hover,.chat-row.active{', '.control.pressed{', '.control.warning{', '.message.sent{']) {
    assert.ok(values.includes(sel), `brand.css overrides ${sel}`);
  }
});

test('the build ships brand.css and the logo', () => {
  const build = read('scripts/build.mjs');
  assert.match(build, /'brand\.css'/);
  assert.match(build, /'assets\/cowlsly-labs-logo\.png'/);
});
