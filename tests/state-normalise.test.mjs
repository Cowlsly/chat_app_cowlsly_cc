import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const seedDef = src.match(/const seed=\{.*?\};/)[0];
const helpers = src.match(/function isRecord[\s\S]*?const tidy = tidySending;/)[0];
const { normaliseState, tidySending } = new Function(`${seedDef}\n${helpers}; return { normaliseState, tidySending };`)();

test('normaliseState returns seed for invalid input', () => {
  const s = normaliseState(null);
  assert.equal(s.active, "marla");
  assert.equal(s.chats.length, 2);
  assert.equal(s.chats[0].id, 'marla');
});

test('normaliseState cleans bad IDs and bounds lengths', () => {
  const raw = {
    active: 'bad id with spaces',
    chats: [
      { id: 'ok', name: 'A'.repeat(100), type: 'ai', messages: [{ text: 'hi', id: 'm' }] },
      { id: '', name: '', messages: 'not array' },
      { id: 'ok', name: 'dup', messages: [] },
    ],
  };
  const s = normaliseState(raw);
  assert.equal(s.chats.length, 3);
  assert.equal(s.chats[0].name.length, 60);
  assert.notEqual(s.chats[2].id, 'ok');
  assert.equal(s.active, s.chats[0].id);
});

test('normaliseState drops empty messages and sanitises fields', () => {
  const raw = {
    chats: [{
      id: 'c1',
      name: 'Test',
      messages: [
        { text: '  good  ', mine: true, state: 'bogus', at: 123 },
        { text: '', id: 'empty' },
        { text: '<script>alert(1)</script>' },
      ],
    }],
  };
  const s = normaliseState(raw);
  assert.equal(s.chats[0].messages.length, 2);
  assert.equal(s.chats[0].messages[0].text, 'good');
  assert.equal(s.chats[0].messages[0].state, 'sent');
});

test('tidySending converts stalled sending to sent', () => {
  const s = { chats: [{ messages: [{ state: 'sending', text: 'x' }] }] };
  tidySending(s);
  assert.equal(s.chats[0].messages[0].state, 'sent');
});
