// forward-picker.js: filtering, keyboard movement, picking, cancelling and labelling, on a small fake DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MOD = process.env.PICKER_UNDER_TEST || join(root, 'forward-picker.js');
const load = () => import(MOD);

function makeDoc() {
  const doc = { activeElement: null };
  class Node {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.attrs = {}; this.listeners = {}; this._text = ''; this.disabled = false; this.value = ''; this.open = false; }
    set textContent(v) { this.children = []; this._text = String(v); }
    get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'open') this.open = true; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((c) => c !== this); this.parentNode = null; }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === doc.body || n === doc.head; }
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
    dispatch(type, init = {}) { const e = { type, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...init };
      for (let n = this; n; n = n.parentNode) for (const f of n.listeners[type] || []) f(e); return e; }
    click() { if (!this.disabled) this.dispatch('click'); }
    focus() { if (!this.disabled) doc.activeElement = this; }
    showModal() { this.open = true; }
    close() { this.open = false; }
    all(pred, out = []) { for (const c of this.children) { if (pred(c)) out.push(c); c.all(pred, out); } return out; }
  }
  doc.createElement = (t) => new Node(t);
  doc.body = new Node('body'); doc.head = new Node('head');
  return doc;
}

const chats = [
  { id: 'marla', name: 'Marla', status: 'Online · AI contact' },
  { id: 'support', name: 'Cowlsly Support', status: 'Demo contact' },
  { id: 'eewon', name: 'EeWon', status: 'Lead engineer' },
  { id: 'spam', name: 'Spammy', status: 'Demo', blocked: true },
];
const targets = (p) => p.buttons().map((b) => b.getAttribute('data-id'));
const key = (node, k) => node.dispatch('keydown', { key: k });
const type = (p, v) => { p.search.value = v; p.search.dispatch('input'); };

function open(extra = {}) {
  const doc = makeDoc(); const calls = { pick: [], close: [], focus: 0 };
  return load().then(({ openForwardPicker }) => {
    const p = openForwardPicker({ chats, currentId: 'marla', text: 'Hello <b>there</b>', doc,
      onPick: (c) => calls.pick.push(c.id), onClose: (r) => calls.close.push(r), returnFocus: () => calls.focus++, ...extra });
    return { doc, p, calls };
  });
}

test('forwardTargets excludes the current chat and filters by name, ignoring case and spaces', async () => {
  const { forwardTargets } = await load();
  assert.deepEqual(forwardTargets(chats, 'marla').map((c) => c.id), ['support', 'eewon', 'spam']);
  assert.deepEqual(forwardTargets(chats, 'marla', '  SUPP ').map((c) => c.id), ['support']);
  assert.deepEqual(forwardTargets(chats, 'marla', 'marla'), []);
});

test('moveIndex walks the list and returns -1 to go back up to the search box', async () => {
  const { moveIndex } = await load();
  assert.equal(moveIndex(0, 3, 'ArrowDown'), 1);
  assert.equal(moveIndex(2, 3, 'ArrowDown'), 2);
  assert.equal(moveIndex(0, 3, 'ArrowUp'), -1);
  assert.equal(moveIndex(1, 3, 'Home'), 0);
  assert.equal(moveIndex(0, 3, 'End'), 2);
});

test('the picker opens as a labelled modal with the search box focused and every other chat listed', async () => {
  const { doc, p } = await open();
  assert.equal(p.dialog.open, true);
  assert.equal(p.dialog.isConnected, true);
  assert.equal(p.dialog.getAttribute('aria-labelledby'), 'forward-title');
  assert.equal(doc.activeElement, p.search);
  assert.equal(p.search.getAttribute('aria-controls'), 'forward-list');
  assert.deepEqual(targets(p), ['support', 'eewon', 'spam']);
  assert.equal(p.buttons()[0].getAttribute('aria-label'), 'Forward to Cowlsly Support');
  const status = p.dialog.all((n) => n.getAttribute('role') === 'status')[0];
  assert.equal(status.textContent, '3 chats');
  // The message preview is text, not markup.
  assert.ok(p.dialog.all((n) => n.textContent === 'Hello <b>there</b>' && n.tagName === 'P').length);
  assert.ok(doc.head.children.some((l) => /forward-picker\.css$/.test(l.href)), 'its stylesheet is loaded');
});

test('typing filters the list, announces the count, and shows an empty state', async () => {
  const { p } = await open();
  type(p, 'ee');
  assert.deepEqual(targets(p), ['eewon']);
  assert.equal(p.dialog.all((n) => n.getAttribute('role') === 'status')[0].textContent, '1 chat matching “ee”');
  type(p, 'zzz');
  assert.deepEqual(targets(p), []);
  assert.ok(p.list.all((n) => n.textContent === 'No chats match “zzz”').length);
});

test('arrow keys move between chats, skip blocked ones, and ArrowUp from the top returns to search', async () => {
  const { doc, p } = await open();
  key(p.search, 'ArrowDown');
  assert.equal(doc.activeElement.getAttribute('data-id'), 'support');
  key(doc.activeElement, 'ArrowDown');
  assert.equal(doc.activeElement.getAttribute('data-id'), 'eewon');
  key(doc.activeElement, 'ArrowDown');
  assert.equal(doc.activeElement.getAttribute('data-id'), 'eewon', 'the blocked chat is not focusable');
  key(doc.activeElement, 'Home');
  assert.equal(doc.activeElement.getAttribute('data-id'), 'support');
  key(doc.activeElement, 'ArrowUp');
  assert.equal(doc.activeElement, p.search);
});

test('clicking a chat picks it once, closes the dialog and returns focus', async () => {
  const { p, calls } = await open();
  p.buttons()[1].click();
  p.buttons()[1].click();
  assert.deepEqual(calls.pick, ['eewon']);
  assert.deepEqual(calls.close, ['picked']);
  assert.equal(calls.focus, 1);
  assert.equal(p.dialog.open, false);
  assert.equal(p.dialog.isConnected, false);
});

test('Enter in the search box picks the first match', async () => {
  const { p, calls } = await open();
  type(p, 'support');
  const e = key(p.search, 'Enter');
  assert.equal(e.defaultPrevented, true);
  assert.deepEqual(calls.pick, ['support']);
});

test('a blocked chat is shown as blocked and cannot be picked', async () => {
  const { p, calls } = await open();
  const spam = p.buttons().find((b) => b.getAttribute('data-id') === 'spam');
  assert.equal(spam.disabled, true);
  assert.match(spam.getAttribute('aria-label'), /blocked/);
  spam.click();
  type(p, 'spam'); key(p.search, 'Enter');
  assert.deepEqual(calls.pick, []);
});

test('Escape, the native cancel event, the Cancel button and a backdrop click all cancel without picking', async () => {
  for (const how of ['escape', 'cancel', 'button', 'backdrop']) {
    const { p, calls } = await open();
    if (how === 'escape') key(p.search, 'Escape');
    if (how === 'cancel') p.dialog.dispatch('cancel');
    if (how === 'button') p.cancel.click();
    if (how === 'backdrop') p.dialog.dispatch('click');
    assert.deepEqual(calls.pick, [], how);
    assert.deepEqual(calls.close, ['cancel'], how);
    assert.equal(calls.focus, 1, how);
    assert.equal(p.dialog.isConnected, false, how);
  }
});

test('the build ships the picker script and stylesheet', () => {
  // Checked statically: tests/build.test.mjs rebuilds dist/ in parallel, so this test does not touch dist/.
  const build = readFileSync(join(root, 'scripts/build.mjs'), 'utf8');
  for (const f of ['forward-picker.js', 'forward-picker.css']) { assert.ok(build.includes(`'${f}'`), `scripts/build.mjs copies ${f}`); assert.ok(existsSync(join(root, f)), f); }
});
