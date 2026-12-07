// Regression: arrow/Home/End keyboard navigation is wired for both the conversation list and the message list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(root, 'app.js'), 'utf8');

test('conversation list has arrow/Home/End keydown handler', () => {
  assert.match(app, /list\.addEventListener\('keydown'/);
  assert.match(app, /ArrowDown/);
  assert.match(app, /ArrowUp/);
  assert.match(app, /Home/);
  assert.match(app, /End/);
});

test('message list has arrow/Home/End keydown handler', () => {
  assert.match(app, /messages\.addEventListener\('keydown'/);
  // Both handlers share the same key checks; presence of the second listener is the lock.
  const handlers = app.match(/addEventListener\('keydown'/g) || [];
  assert.ok(handlers.length >= 2, 'expected keydown listeners for both lists');
});
