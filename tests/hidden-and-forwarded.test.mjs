// The [hidden] reply banner and message-search bar stay hidden at every width, and forwarded messages carry a styled "Forwarded" label.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { appSource } from './helpers/app-source.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const APP = process.env.APP_UNDER_TEST || join(root, 'app.js');
const squash = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, '');
// Stylesheets linked from index.html, in order (these apply on first paint, before any script runs).
const linkedSheets = () => [...read('index.html').matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/gi)].map((m) => m[1]);
const allCss = () => linkedSheets().filter((f) => existsSync(join(root, f))).map((f) => squash(read(f))).join('');

test('a linked stylesheet makes [hidden] beat component display rules', () => {
  const css = allCss();
  assert.match(css, /(^|})\[hidden\]{display:none!important;?}/, 'expected a [hidden]{display:none!important} rule in a stylesheet linked from index.html');
});

test('every hidden-on-load element whose class sets display is actually hidden', () => {
  const html = read('index.html');
  const css = allCss();
  const guarded = /(^|})\[hidden\]{display:none!important;?}/.test(css);
  const hiddenEls = [...html.matchAll(/<(\w+)\b([^>]*\shidden(?:\s|>|=)[^>]*)>?/g)].map((m) => ({ id: (m[2].match(/id="([^"]+)"/) || [])[1], cls: ((m[2].match(/class="([^"]+)"/) || [])[1] || '').split(/\s+/).filter(Boolean) }));
  const ids = hiddenEls.map((e) => e.id);
  assert.ok(ids.includes('reply-banner') && ids.includes('message-search-bar'), `found hidden elements: ${ids}`);
  for (const el of hiddenEls) for (const c of el.cls) {
    const setsDisplay = new RegExp(`\\.${c}(?![\\w-])[^{}]*{[^}]*display:(?!none)`).test(css);
    if (setsDisplay) assert.ok(guarded, `#${el.id} has hidden but .${c} sets display, so it would show`);
  }
});

test('the guard stylesheet is linked (no flash before app.js runs) and shipped by build and lint', () => {
  assert.ok(linkedSheets().includes('message-states.css'), 'index.html links message-states.css');
  assert.ok(linkedSheets().indexOf('message-states.css') > linkedSheets().indexOf('styles.css'), 'linked after styles.css');
  for (const f of ['scripts/build.mjs', 'scripts/lint.mjs']) assert.ok(read(f).includes("'message-states.css'"), `${f} lists message-states.css`);
});

test('the Forwarded label has its own style using theme tokens', () => {
  const css = allCss();
  const rule = css.match(/\.message\.forwarded-label{([^}]*)}/);
  assert.ok(rule, 'expected a .message .forwarded-label rule');
  assert.match(rule[1], /color:var\(--muted\)/);
  assert.match(rule[1], /font-size:/);
});

// Minimal fake DOM, enough to render one chat.
class El {
  constructor(id = '') { this.id = id; this.children = []; this.attrs = {}; this.dataset = {}; this.value = ''; this.hidden = false; this.textContent = ''; this._html = ''; this.listeners = {};
    const cls = new Set(); this.classList = { add: (c) => cls.add(c), remove: (c) => cls.delete(c), toggle: (c, on) => (on ?? !cls.has(c)) ? cls.add(c) : cls.delete(c), contains: (c) => cls.has(c) }; }
  set innerHTML(v) { this._html = v; if (v === '') this.children = []; }
  get innerHTML() { return this._html; }
  get outerHTML() { return this._html + this.children.map((c) => c.outerHTML).join(''); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  appendChild(c) { this.children.push(c); return c; }
  querySelectorAll() { return []; } querySelector() { return null; }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  focus() {} close() {} showModal() {} requestSubmit() {}
}
function renderChat(messages) {
  const src = appSource(APP);
  const els = new Map(); const $ = (s) => { if (!els.has(s)) els.set(s, new El(s)); return els.get(s); };
  const stored = { active: 'a', chats: [{ id: 'a', name: 'A', type: 'person', status: 'Demo', muted: false, blocked: false, messages }] };
  const storage = new Map([['cowlsly-chat-demo-v1', JSON.stringify(stored)]]);
  const ctx = vm.createContext({ document: { querySelector: $, createElement: () => new El(), body: new El('body'), getElementById: (id) => $('#' + id) },
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) }, navigator: {}, crypto: { randomUUID: () => 'id' }, structuredClone,
    setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: () => 0, Date, JSON, String, Math,
    showToast() {}, setLoading() {}, preventDuplicate: (_e, fn) => fn(), openDialog() {}, closeDialog() {}, openForwardPicker() {} });
  vm.runInContext(src, ctx, { filename: 'app.js' });
  return $('#messages').children.map((c) => c.innerHTML);
}

test('a forwarded message opens with a "Forwarded" label; ordinary messages have none', () => {
  const [fwd, plain] = renderChat([
    { id: 'f', mine: true, text: 'hello <b>x</b>', at: 0, state: 'delivered', forwarded: true },
    { id: 'p', mine: false, text: 'plain', at: 0, state: 'read' },
  ]);
  assert.match(fwd, /^<div class="forwarded-label"><span class="fwd-icon" aria-hidden="true">↪<\/span>Forwarded<\/div>/, 'label comes first in the bubble, icon hidden from screen readers');
  assert.equal(fwd.split('Forwarded').length - 1, 1, 'label appears once (not also in the meta row)');
  assert.match(fwd, /hello &lt;b&gt;x&lt;\/b&gt;/);
  assert.doesNotMatch(plain, /forwarded-label|Forwarded/);
});
