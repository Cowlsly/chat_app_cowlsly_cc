import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normaliseState, tidyState, escapeHtml, SEED, cleanId, MAX_MESSAGE_LENGTH } from '../state.js';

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
      { id: '!!!', name: 'Bad', messages: [{ text: 'x'.repeat(5000) }] }, // bad id, over-long text
    ],
  };
  const st = normaliseState(raw);
  assert.equal(st.chats.length, 3);
  assert.ok(st.chats.some(c => c.id === 'good'));
  assert.ok(st.chats.some(c => c.id.startsWith('restored-')));
  const long = st.chats.find(c => c.name === 'Bad');
  assert.equal(long.messages[0].text.length, MAX_MESSAGE_LENGTH);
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
  assert.equal(escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(escapeHtml('"quotes" & amps'), '&quot;quotes&quot; &amp; amps');
  assert.equal(escapeHtml("it's"), 'it&#39;s');
});

test('cleanId rejects invalid and accepts safe identifiers', () => {
  assert.equal(cleanId('good_id-123'), 'good_id-123');
  assert.equal(cleanId('bad id'), '');
  assert.equal(cleanId(''), '');
  assert.equal(cleanId(null), '');
});

test('a message as long as the composer allows (and its quote) survives a reload intact', () => {
  const text = 'y'.repeat(MAX_MESSAGE_LENGTH);
  const st = tidyState({ chats: [{ id: 'a', name: 'A', messages: [{ id: 'm', text, replyText: text, state: 'read' }] }] });
  assert.equal(st.chats[0].messages[0].text, text);
  assert.equal(st.chats[0].messages[0].replyText, text);
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, new RegExp(`id="message-input"[^>]*maxlength="${MAX_MESSAGE_LENGTH}"`));
});
