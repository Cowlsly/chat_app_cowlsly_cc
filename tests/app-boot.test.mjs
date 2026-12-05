import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { appSource } from './helpers/app-source.mjs';

const APP = process.env.APP_UNDER_TEST || new URL('../app.js', import.meta.url).pathname;

test('app.js and ui.js parse as JavaScript', () => {
  for (const file of [APP, new URL('../ui.js', import.meta.url).pathname]) {
    const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${file} has a syntax error:\n${r.stderr}`);
  }
});

// A tiny fake DOM: just enough for app.js to boot and render.
class El {
  constructor(id = '') { this.id = id; this.children = []; this.attrs = {}; this.dataset = {}; this.value = ''; this.hidden = false; this.textContent = ''; this._html = ''; this.listeners = {};
    const cls = new Set(); this.classList = { add: (c) => cls.add(c), remove: (c) => cls.delete(c), toggle: (c, on) => (on ?? !cls.has(c)) ? cls.add(c) : cls.delete(c), contains: (c) => cls.has(c) }; }
  set innerHTML(v) { this._html = v; if (v === '') this.children = []; }
  get innerHTML() { return this._html; }
  get outerHTML() { return this._html + this.children.map((c) => c.outerHTML).join(''); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  appendChild(c) { this.children.push(c); return c; }
  querySelectorAll() { return []; }
  querySelector() { return null; }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  focus() {} close() {} showModal() {} requestSubmit() {}
}

function boot(stored) {
  const src = appSource(APP);
  const els = new Map();
  const get = (sel) => { if (!els.has(sel)) els.set(sel, new El(sel)); return els.get(sel); };
  const storage = new Map(stored ? [['cowlsly-chat-demo-v1', JSON.stringify(stored)]] : []);
  const ctx = vm.createContext({
    document: { querySelector: get, createElement: () => new El(), body: new El('body'), getElementById: (id) => get('#' + id) },
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
    navigator: {}, crypto: { randomUUID: () => 'id-' + Math.random() }, structuredClone, setTimeout: () => 0, clearTimeout() {},
    requestAnimationFrame: () => 0, Date, JSON, String, Math,
    showToast() {}, setLoading() {}, preventDuplicate: (_el, fn) => fn(), openDialog() {}, closeDialog() {}, openForwardPicker() {},
  });
  vm.runInContext(src, ctx, { filename: 'app.js' });
  return get;
}

test('the chat boots and renders the seeded conversation list and messages', () => {
  const $ = boot();
  assert.equal($('#active-name').textContent, 'Marla');
  assert.equal($('#conversation-list').children.length, 2);
  assert.match($('#messages').outerHTML, /Keep it clear and simple\./);
});

test('a message containing quotes renders once-escaped, so it shows as typed', () => {
  const $ = boot({ active: 'q', chats: [{ id: 'q', name: 'Quotes "QA"', type: 'person', status: 'Demo', muted: false, blocked: false,
    messages: [{ id: 'x', mine: false, text: 'She said "hi" & <b>left</b>', at: 0, state: 'read' }] }] });
  const html = $('#messages').outerHTML;
  assert.match(html, /She said &quot;hi&quot; &amp; &lt;b&gt;left&lt;\/b&gt;/);
  assert.doesNotMatch(html, /&amp;quot;|<b>/);
  assert.match($('#conversation-list').outerHTML, /Quotes &quot;QA&quot;/);
});
