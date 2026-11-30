// Forward-target picker for Cowlsly Chat: a searchable, keyboard and screen-reader friendly dialog
// that lets you choose which chat a message is forwarded to. It builds its own DOM with textContent
// (never innerHTML), so chat names and message text cannot inject markup.

// Chats you can forward to: every chat except the one the message is in, filtered by name.
export function forwardTargets(chats, currentId, query = '') {
  const q = String(query).trim().toLowerCase();
  return (chats || []).filter((c) => c.id !== currentId && (!q || String(c.name).toLowerCase().includes(q)));
}

// Arrow/Home/End movement through a list of `len` items. Returns -1 to mean "back to the search box".
export function moveIndex(i, len, key) {
  if (!len) return -1;
  if (key === 'Home') return 0;
  if (key === 'End') return len - 1;
  if (key === 'ArrowDown') return Math.min(i + 1, len - 1);
  if (key === 'ArrowUp') return i <= 0 ? -1 : i - 1;
  return i;
}

let stylesAdded = false;
function ensureStyles(doc) {
  if (stylesAdded || !doc.head) return;
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./forward-picker.css', import.meta.url).href;
  doc.head.appendChild(link);
  stylesAdded = true;
}

function el(doc, tag, props = {}, attrs = {}) {
  const node = doc.createElement(tag);
  Object.assign(node, props);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

// Opens the picker. onPick(chat) is called with the chosen chat; onClose(reason) runs after the dialog
// closes ('picked' or 'cancel'), and returnFocus() puts focus back where the user was.
export function openForwardPicker({ chats, currentId, text = '', onPick, onClose, returnFocus, doc = globalThis.document }) {
  ensureStyles(doc);
  const dialog = el(doc, 'dialog', { className: 'forward-dialog', id: 'forward-dialog' }, { 'aria-labelledby': 'forward-title', 'aria-describedby': 'forward-preview' });
  const card = el(doc, 'div', { className: 'dialog-card forward-card' });
  const title = el(doc, 'h2', { id: 'forward-title', textContent: 'Forward message' });
  const preview = el(doc, 'p', { id: 'forward-preview', className: 'forward-preview', textContent: text });
  const label = el(doc, 'label', { className: 'forward-search' });
  label.appendChild(el(doc, 'span', { className: 'sr-only', textContent: 'Search chats to forward to' }));
  const search = el(doc, 'input', { type: 'search', id: 'forward-search', placeholder: 'Search chats…', autocomplete: 'off' }, { 'aria-controls': 'forward-list', 'aria-describedby': 'forward-count' });
  label.appendChild(search);
  const count = el(doc, 'p', { id: 'forward-count', className: 'sr-only' }, { role: 'status', 'aria-live': 'polite' });
  const list = el(doc, 'ul', { id: 'forward-list', className: 'forward-list' }, { 'aria-label': 'Chats to forward to' });
  const actions = el(doc, 'div', { className: 'dialog-actions' });
  const cancel = el(doc, 'button', { type: 'button', className: 'pill-btn forward-cancel', textContent: 'Cancel' });
  actions.appendChild(cancel);
  for (const n of [title, preview, label, count, list, actions]) card.appendChild(n);
  dialog.appendChild(card);

  let buttons = [];
  let closed = false;
  const close = (reason) => {
    if (closed) return;
    closed = true;
    if (dialog.open && typeof dialog.close === 'function') dialog.close();
    dialog.remove();
    returnFocus?.();
    onClose?.(reason);
  };
  const pick = (chat) => {
    if (!chat || chat.blocked || closed) return;
    onPick?.(chat);
    close('picked');
  };
  const enabled = () => buttons.filter((b) => !b.disabled);

  const renderTargets = () => {
    list.textContent = '';
    const found = forwardTargets(chats, currentId, search.value);
    buttons = found.map((chat) => {
      const li = el(doc, 'li');
      const status = chat.blocked ? 'Blocked, can’t receive messages' : (chat.status || '');
      const b = el(doc, 'button', { type: 'button', className: 'forward-target', disabled: !!chat.blocked },
        { 'aria-label': `Forward to ${chat.name}${chat.blocked ? ' (blocked, can’t receive messages)' : ''}`, 'data-id': chat.id });
      b.appendChild(el(doc, 'span', { className: 'forward-avatar', textContent: String(chat.name)[0] || '?' }, { 'aria-hidden': 'true' }));
      const main = el(doc, 'span', { className: 'forward-main' });
      main.appendChild(el(doc, 'strong', { textContent: chat.name }));
      if (status) main.appendChild(el(doc, 'small', { textContent: status }));
      b.appendChild(main);
      b.addEventListener('click', () => pick(chat));
      b.addEventListener('keydown', (e) => {
        if (e.isComposing || e.keyCode === 229) return;
        const on = enabled();
        const next = moveIndex(on.indexOf(b), on.length, e.key);
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) { e.preventDefault(); (next < 0 ? search : on[next]).focus(); }
      });
      li.appendChild(b);
      list.appendChild(li);
      return b;
    });
    const q = search.value.trim();
    if (!found.length) {
      list.appendChild(el(doc, 'li', { className: 'forward-empty', textContent: q ? `No chats match “${q}”` : 'No other chats yet' }));
      count.textContent = 'No matching chats';
    } else {
      count.textContent = `${found.length} chat${found.length === 1 ? '' : 's'}${q ? ` matching “${q}”` : ''}`;
    }
  };

  search.addEventListener('input', renderTargets);
  search.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown' && enabled().length) { e.preventDefault(); enabled()[0].focus(); }
    if (e.key === 'Enter') { e.preventDefault(); const first = enabled()[0]; if (first) first.click(); }
  });
  cancel.addEventListener('click', () => close('cancel'));
  // Native <dialog> fires 'cancel' on Escape; the keydown handler covers browsers without showModal.
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close('cancel'); });
  dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close('cancel'); } });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close('cancel'); });

  renderTargets();
  doc.body.appendChild(dialog);
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  search.focus();
  return { dialog, search, list, cancel, close, buttons: () => buttons.slice() };
}
