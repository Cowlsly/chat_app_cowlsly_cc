import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseState, tidyState, escapeHtml, SEED, cleanId } from '../state.js';

test('normaliseState returns seed for non-object or empty', () => {
  const empty = normaliseState(null);
  assert.equal(empty.active, SEED.active);
  assert.equal(empty.chats.length, SEED.chats.length);
  const bad = normaliseState({ chats: 'not-array' });
  assert.equal(bad.chats.length, SEED.chats.length);
});

test('normaliseState cleans bad IDs, duplicates, and truncates oversized lists', () => {
  const raw = {
    active: 'bad id with spaces',
    chats: [
      { id: 'good', name: 'Ok', messages: [{ text: 'hi' }] },
      { id: 'good', name: 'Dup', messages: [] }, // duplicate id
      { id: '!!!', name: 'Bad', messages: [{ text: 'x'.repeat(1000) }] }, // bad id, long text
    ],
  };
  const st = normaliseState(raw);
  assert.equal(st.chats.length, 3);
  assert.ok(st.chats.some(c => c.id === 'good'));
  assert.ok(st.chats.some(c => c.id.startsWith('restored-')));
  const long = st.chats.find(c => c.name === 'Bad');
  assert.ok(long.messages[0].text.length <= 500);
});

test('tidyState converts stalled sending to sent and cleans old Fwd prefixes', () => {
  const raw = {
    chats: [{
      id: 'a',
      name: 'A',
      messages: [
        { id: '1', mine: true, text: 'hello', state: 'sending' },
        { id: '2', mine: true, text: 'Fwd: world', replyText: 'world', forwarded: true, state: 'delivered' },
      ],
    }],
  };
  const st = tidyState(raw);
  assert.equal(st.chats[0].messages[0].state, 'sent');
  assert.equal(st.chats[0].messages[1].text, 'world');
  assert.equal(st.chats[0].messages[1].replyText, '');
});

test('escapeHtml neutralises dangerous characters', () => {
  assert.equal(escapeHtml('<script>alert(1)</script>'), '<script>alert(1)</script>');
  assert.equal(escapeHtml('"quotes" & amps'), '"quotes" & amps');
});

test('cleanId rejects invalid and accepts safe identifiers', () => {
  assert.equal(cleanId('good_id-123'), 'good_id-123');
  assert.equal(cleanId('bad id'), '');
  assert.equal(cleanId(''), '');
  assert.equal(cleanId(null), '');
});
