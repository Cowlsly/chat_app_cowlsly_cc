// Regression test: the static build must ship every local file the page loads.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {join, dirname, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const isLocal = ref => ref && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref);

test('build output contains every locally referenced script, stylesheet and module', () => {
  execFileSync(process.execPath, ['scripts/build.mjs'], {cwd: root, stdio: 'pipe'});

  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const queue = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/gi)]
    .map(m => m[1].split(/[?#]/)[0])
    .filter(isLocal);
  assert.ok(queue.length > 0, 'index.html should reference local assets');

  const seen = new Set();
  while (queue.length) {
    const rel = normalize(queue.shift());
    if (seen.has(rel)) continue;
    seen.add(rel);
    assert.ok(existsSync(join(dist, rel)), `dist/${rel} is referenced but missing from the build`);
    if (rel.endsWith('.js') || rel.endsWith('.mjs')) {
      const src = readFileSync(join(dist, rel), 'utf8');
      for (const m of src.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]/g)) {
        const spec = m[1] || m[2] || m[3];
        if (spec.startsWith('.')) queue.push(join(dirname(rel), spec));
      }
    }
  }
  assert.ok(seen.has('ui.js'), 'ui.js (imported by app.js) should be part of the build');
});
