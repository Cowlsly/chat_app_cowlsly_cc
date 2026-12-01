// On touch and phone widths, the per-message actions are always visible and every button is a 44px target.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'message-states.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, '');
const block = (css.match(/@media\(hover:none\),\(pointer:coarse\),\(max-width:720px\){(.*?})}/) || [])[1] || '';
test('a touch/phone media block exists in message-states.css', () => { assert.ok(block, 'expected @media (hover:none),(pointer:coarse),(max-width:720px)'); });
test('message actions are shown in flow, not hover-only', () => {
  assert.match(block, /\.message\.message-actions{[^}]*display:flex/);
  assert.match(block, /\.message\.message-actions{[^}]*position:static/);
});
test('each message action button is at least 44px square', () => {
  assert.match(block, /\.message\.message-actionsbutton{[^}]*min-width:44px/);
  assert.match(block, /\.message\.message-actionsbutton{[^}]*min-height:44px/);
});
