// Send, retry and forward flow in app.js, driven through a tiny fake DOM with a manual clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { appSource } from './helpers/app-source.mjs';

const APP = process.env.APP_UNDER_TEST || new URL('../app.js', import.meta.url).pathname;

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

function boot(stored, { autoPick = true } = {}) {
  const src = appSource(APP);
  const els = new Map();
  const $ = (sel) => { if (!els.has(sel)) els.set(sel, new El(sel)); return els.get(sel); };
  const storage = new Map(stored ? [['cowlsly-chat-demo-v1', JSON.stringify(stored)]] : []);
  let now = 0; let timers = []; let n = 0; const toasts = []; const pickers = [];
  const ctx = vm.createContext({
    document: { querySelector: $, createElement: () => new El(), body: new El('body'), getElementById: (id) => $('#' + id) },
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
    navigator: {}, crypto: { randomUUID: () => 'id-' + (++n) }, structuredClone,
    setTimeout: (fn, ms = 0) => { timers.push({ fn, at: now + ms }); return timers.length; }, clearTimeout() {},
    requestAnimationFrame: () => 0, Date, JSON, String, Math,
    showToast: (t) => toasts.push(t), setLoading() {}, preventDuplicate: (_el, fn) => fn(), openDialog() {}, closeDialog() {},
    // The forward picker (forward-picker.js) is stubbed: autoPick chooses the first offered chat, otherwise the test picks.
    openForwardPicker: (o) => { pickers.push(o); if (autoPick) o.onPick(o.chats.find((c) => c.id !== o.currentId)); },
  });
  vm.runInContext(src, ctx, { filename: 'app.js' });
  const advance = (ms) => { now += ms; const due = timers.filter((t) => t.at <= now); timers = timers.filter((t) => t.at > now); due.forEach((t) => t.fn()); };
  const state = () => vm.runInContext('state', ctx);
  const send = (text) => { $('#message-input').value = text; $('#composer').listeners.submit.forEach((f) => f({ preventDefault() {}, target: new El() })); };
  return { $, ctx, state, advance, send, toasts, storage, pickers };
}

const lastOf = (st, id) => st.chats.find((c) => c.id === id).messages.at(-1);
const retryShown = ($) => /data-act="retry"/.test($('#messages').outerHTML);

test('a new message is "sending" with no Retry button during the delivery window, then delivered', () => {
  const app = boot();
  app.send('Hello there');
  assert.equal(lastOf(app.state(), 'marla').state, 'sending');
  assert.equal(retryShown(app.$), false, 'Retry must not flash during the send window');
  app.advance(549);
  assert.equal(lastOf(app.state(), 'marla').state, 'sending');
  app.advance(1);
  assert.equal(lastOf(app.state(), 'marla').state, 'delivered');
  assert.equal(retryShown(app.$), false);
});

test('two quick sends are each delivered (the timer tracks its own message, not the last one)', () => {
  const app = boot();
  app.send('one'); app.advance(100); app.send('two');
  app.advance(1000);
  const msgs = app.state().chats.find((c) => c.id === 'marla').messages.slice(-2);
  assert.deepEqual(JSON.parse(JSON.stringify(msgs.map((m) => [m.text, m.state]))), [['one', 'delivered'], ['two', 'delivered']]);
});

test('a stalled "sent" message offers Retry, which hides it while resending and then delivers', () => {
  const app = boot({ active: 'a', chats: [{ id: 'a', name: 'A', type: 'person', status: 'Demo', muted: false, blocked: false,
    messages: [{ id: 'x', mine: true, text: 'stuck', at: 0, state: 'sent' }] }] });
  assert.equal(retryShown(app.$), true);
  const m = lastOf(app.state(), 'a');
  app.ctx.messageAction(m, 'retry');
  assert.equal(m.state, 'sending');
  assert.equal(retryShown(app.$), false);
  app.ctx.messageAction(m, 'retry'); // a second tap during the window is ignored
  app.advance(700);
  assert.equal(m.state, 'delivered');
  assert.equal(app.toasts.filter((t) => t === 'Delivered').length, 1);
});

test('a message left "sending" by a reload becomes retryable', () => {
  const app = boot({ active: 'a', chats: [{ id: 'a', name: 'A', type: 'person', status: 'Demo', muted: false, blocked: false,
    messages: [{ id: 'x', mine: true, text: 'lost timer', at: 0, state: 'sending' }] }] });
  assert.equal(lastOf(app.state(), 'a').state, 'sent');
  assert.equal(retryShown(app.$), true);
});

test('forwarding shows the text once, marks it forwarded, and refreshes the target chat preview', () => {
  const app = boot();
  const src = app.state().chats.find((c) => c.id === 'marla').messages.find((m) => m.id === 'm1');
  app.ctx.messageAction(src, 'forward');
  const fwd = lastOf(app.state(), 'support');
  assert.equal(fwd.text, src.text, 'no "Fwd: " prefix');
  assert.equal(fwd.replyText ?? '', '', 'no quote that repeats the same text');
  assert.equal(fwd.forwarded, true);
  assert.equal(fwd.state, 'sending');
  const listHtml = app.$('#conversation-list').outerHTML;
  assert.match(listHtml, /Cowlsly Support[\s\S]*Hi Cowy — this is the Cowlsly Chat demo shell/, 'target row shows the forwarded text right away');
  app.advance(550);
  assert.equal(fwd.state, 'delivered');
  // Open the target chat: the text appears once and is labelled.
  vm.runInContext("state.active='support';render()", app.ctx);
  const html = app.$('#messages').outerHTML;
  assert.equal(html.split('Hi Cowy — this is the Cowlsly Chat demo shell').length - 1, 1);
  assert.match(html, /Forwarded/);
  assert.doesNotMatch(html, /Fwd:/);
});

test('old stored forwards ("Fwd: x" quoting x) are shown once', () => {
  const app = boot({ active: 'a', chats: [{ id: 'a', name: 'A', type: 'person', status: 'Demo', muted: false, blocked: false,
    messages: [{ id: 'x', mine: true, text: 'Fwd: hello', replyText: 'hello', forwarded: true, at: 0, state: 'delivered' }] }] });
  const m = lastOf(app.state(), 'a');
  assert.equal(m.text, 'hello');
  assert.equal(m.replyText, '');
  assert.doesNotMatch(app.$('#messages').outerHTML, /Fwd:|class="quoted"/);
});

const three = () => ({ active: 'a', chats: ['a', 'b', 'c'].map((id) => ({ id, name: id.toUpperCase() + ' chat', type: 'person', status: 'Demo', muted: false, blocked: false,
  messages: id === 'a' ? [{ id: 'x', mine: false, text: 'pass this on', at: 0, state: 'read' }] : [] })) });

test('forward opens the picker for this message instead of sending to the first other chat', () => {
  const app = boot(three(), { autoPick: false });
  app.ctx.messageAction(lastOf(app.state(), 'a'), 'forward');
  assert.equal(app.pickers.length, 1, 'the picker opens');
  const p = app.pickers[0];
  assert.equal(p.currentId, 'a');
  assert.equal(p.text, 'pass this on');
  assert.equal(typeof p.onPick, 'function');
  assert.equal(typeof p.returnFocus, 'function');
  for (const id of ['b', 'c']) assert.equal(app.state().chats.find((c) => c.id === id).messages.length, 0, 'nothing is sent until a chat is picked');
});

test('the chat picked in the picker receives the forward (not just the first other chat)', () => {
  const app = boot(three(), { autoPick: false });
  app.ctx.messageAction(lastOf(app.state(), 'a'), 'forward');
  app.pickers[0].onPick(app.state().chats.find((c) => c.id === 'c'));
  const st = app.state();
  assert.equal(st.chats.find((c) => c.id === 'b').messages.length, 0);
  const fwd = lastOf(st, 'c');
  assert.equal(fwd.text, 'pass this on');
  assert.equal(fwd.forwarded, true);
  assert.equal(fwd.state, 'sending');
  assert.equal(app.toasts.at(-1), 'Forwarded to C chat');
  app.advance(550);
  assert.equal(fwd.state, 'delivered');
});

test('cancelling the picker forwards nothing, and a blocked chat cannot receive a forward', () => {
  const st0 = three(); st0.chats[2].blocked = true;
  const app = boot(st0, { autoPick: false });
  app.ctx.messageAction(lastOf(app.state(), 'a'), 'forward');
  app.pickers[0].onClose?.('cancel');
  assert.equal(app.state().chats.find((c) => c.id === 'b').messages.length, 0);
  app.pickers[0].onPick(app.state().chats.find((c) => c.id === 'c'));
  assert.equal(app.state().chats.find((c) => c.id === 'c').messages.length, 0, 'blocked chat stays empty');
  assert.doesNotMatch(app.toasts.join('|'), /Forwarded to C chat/);
});
