/**
 * Robust state normalisation and HTML escaping for the Cowlsly Chat demo.
 * Adapted from the structured approach in open PR #4 to the current flat data model.
 * Protects against corrupt localStorage, oversized data, and injection.
 */

export const SEED = Object.freeze({
  active: 'marla',
  sound: false,
  volume: 0.5,
  reducedMotion: false,
  chats: [
    {
      id: 'marla',
      name: 'Marla',
      type: 'ai',
      status: 'Online · AI contact',
      muted: false,
      blocked: false,
      messages: [
        { id: 'm1', mine: false, text: 'Hi Cowy — this is the Cowlsly Chat demo shell. Nothing here leaves this browser.', at: Date.now() - 3600000, state: 'read' },
        { id: 'm2', mine: true, text: 'Good. Keep it clear and simple.', at: Date.now() - 3500000, state: 'read' },
      ],
    },
    {
      id: 'support',
      name: 'Cowlsly Support',
      type: 'person',
      status: 'Demo contact',
      muted: false,
      blocked: false,
      messages: [
        { id: 's1', mine: false, text: 'Welcome to the messenger preview. Use the controls to test the interaction model.', at: Date.now() - 7200000, state: 'delivered' },
      ],
    },
  ],
});

// Matches the composer's maxlength in index.html, so a reload never cuts a message (or its quote) short.
export const MAX_MESSAGE_LENGTH = 4000;

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function cleanId(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value.trim();
  return /^[A-Za-z0-9_-]{1,80}$/.test(cleaned) ? cleaned : '';
}

function cleanText(value, fallback, maxLength) {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim();
  return cleaned ? cleaned.slice(0, maxLength) : fallback;
}

function normaliseMessage(value) {
  if (!isRecord(value) || typeof value.text !== 'string') return null;
  const text = value.text.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!text) return null;
  return {
    id: cleanId(value.id) || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    mine: Boolean(value.mine),
    text,
    at: typeof value.at === 'number' && Number.isFinite(value.at) ? value.at : Date.now(),
    state: ['sending', 'sent', 'delivered', 'read', 'failed'].includes(value.state) ? value.state : 'sent',
    replyText: cleanText(value.replyText, '', MAX_MESSAGE_LENGTH),
    forwarded: Boolean(value.forwarded),
    saved: Boolean(value.saved),
    reaction: cleanText(value.reaction, '', 8),
    edited: Boolean(value.edited),
  };
}

export function normaliseState(raw) {
  if (!isRecord(raw)) return structuredClone(SEED);

  const chats = [];
  const seenIds = new Set();
  const candidates = Array.isArray(raw.chats) ? raw.chats.slice(0, 50) : [];

  for (const [index, candidate] of candidates.entries()) {
    if (!isRecord(candidate)) continue;
    let id = cleanId(candidate.id);
    if (!id || seenIds.has(id)) {
      id = `restored-${index + 1}`;
      while (seenIds.has(id)) id = `${id}-copy`;
    }
    seenIds.add(id);

    const messages = Array.isArray(candidate.messages)
      ? candidate.messages.slice(-200).map(normaliseMessage).filter(Boolean)
      : [];

    chats.push({
      id,
      name: cleanText(candidate.name, `Contact ${index + 1}`, 60),
      type: ['ai', 'person', 'group'].includes(candidate.type) ? candidate.type : 'person',
      status: cleanText(candidate.status, 'Demo contact', 80),
      muted: Boolean(candidate.muted),
      blocked: Boolean(candidate.blocked),
      messages,
    });
  }

  if (!chats.length) return structuredClone(SEED);

  const requestedActive = cleanId(raw.active);
  const active = chats.some((c) => c.id === requestedActive) ? requestedActive : chats[0].id;

  return {
    active,
    sound: Boolean(raw.sound),
    volume: Math.min(1, Math.max(0, Number(raw.volume) || 0.5)),
    reducedMotion: Boolean(raw.reducedMotion),
    chats,
  };
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

// Tidy helper used on load (preserves existing behaviour from app.js)
export function tidyState(st) {
  const cleaned = normaliseState(st);
  for (const c of cleaned.chats) {
    for (const m of c.messages) {
      if (m.state === 'sending') m.state = 'sent';
      if (m.forwarded && m.replyText && m.text === `Fwd: ${m.replyText}`) {
        m.text = m.replyText;
        m.replyText = '';
      }
    }
  }
  return cleaned;
}
