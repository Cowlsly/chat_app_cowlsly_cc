import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// app.js touches the DOM at import time, so pull out just the esc() helper and evaluate it.
const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const line = src.split('\n').find((l) => l.startsWith('const esc='));
assert.ok(line, 'app.js must define const esc=');
const esc = new Function(`${line}; return esc;`)();

test('esc() encodes every HTML-significant character', () => {
  assert.equal(esc('&'), '&');
  assert.equal(esc('<'), '<');
  assert.equal(esc('>'), '>');
  assert.equal(esc('"'), '"');
  assert.equal(esc("'"), '&#39;');
});

test('esc() neutralises markup in message text', () => {
  const out = esc('<img src=x onerror="alert(1)">');
  assert.equal(out, '<img src=x onerror="alert(1)">');
  assert.doesNotMatch(out, /[<>"]/);
});

test('esc() leaves plain text alone and stringifies non-strings', () => {
  assert.equal(esc('Hi Cowy — keep it simple'), 'Hi Cowy — keep it simple');
  assert.equal(esc(42), '42');
  assert.equal(esc('a & b'), 'a & b');
});
