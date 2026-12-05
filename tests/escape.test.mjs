import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// app.js renders text with esc(), which is escapeHtml from state.js (imported as esc).
import { escapeHtml as esc } from '../state.js';
const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
test('app.js renders with escapeHtml from state.js', () => {
  assert.match(src, /^import\s*\{[^}]*\bescapeHtml as esc\b[^}]*\}\s*from\s*'\.\/state\.js'/m);
  assert.doesNotMatch(src, /^const esc=/m, 'app.js must not shadow the shared escaper');
});

// Minimal HTML text decoder: what a browser shows for escaped text inside an element.
const decode = (html) =>
  html.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);

test('esc() encodes every HTML-significant character exactly once', () => {
  assert.equal(esc('&'), '&amp;');
  assert.equal(esc('<'), '&lt;');
  assert.equal(esc('>'), '&gt;');
  assert.equal(esc('"'), '&quot;');
  assert.equal(esc("'"), '&#39;');
});

test('a message with double quotes is shown as typed, not as &quot;', () => {
  const typed = 'She said "keep it simple" & it\'s <fine>';
  const shown = decode(esc(typed));
  assert.equal(shown, typed);
  assert.doesNotMatch(shown, /&quot;|&amp;/);
});

test('esc() neutralises markup in message text and attributes', () => {
  const out = esc('<img src=x onerror="alert(1)">');
  assert.equal(out, '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  assert.doesNotMatch(out, /[<>"]/);
  assert.doesNotMatch(esc('" onmouseover="x'), /"/);
});

test('esc() leaves plain text alone and stringifies non-strings', () => {
  assert.equal(esc('Hi Cowy — keep it simple'), 'Hi Cowy — keep it simple');
  assert.equal(esc(42), '42');
  assert.equal(esc('a & b'), 'a &amp; b');
});
