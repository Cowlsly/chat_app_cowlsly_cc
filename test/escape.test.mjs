import { test } from 'node:test';
import assert from 'node:assert/strict';

// Mirror of the esc function from app.js for regression testing
const esc = s => String(s).replace(/[&<>"']/g, m => ({
  '&': '&',
  '<': '<',
  '>': '>',
  '"': '"',
  "'": '&#39;'
}[m]));

test('escapes HTML special characters', () => {
  assert.equal(esc('<script>alert(1)</script>'), '<script>alert(1)</script>');
  assert.equal(esc('a & b "quote" \'single\''), 'a & b "quote" &#39;single&#39;');
  assert.equal(esc('plain text'), 'plain text');
  assert.equal(esc(''), '');
});
