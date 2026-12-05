// app.js is an ES module. The fake-DOM tests run it as a plain script in a vm context,
// so its import lines are removed. Imports from ./state.js are inlined (state.js has no
// DOM access), keeping app.js wired to the real SEED, tidyState and escapeHtml under test.
// Other imports (ui.js, forward-picker.js) stay stubbed by each test's context.
import { readFileSync } from 'node:fs';

const STATE = new URL('../../state.js', import.meta.url);

export function appSource(appPath) {
  const app = readFileSync(appPath, 'utf8');
  const stateImport = app.match(/^import\s*\{([^}]*)\}\s*from\s*'\.\/state\.js';?\s*$/m);
  let prelude = '';
  if (stateImport) {
    const body = readFileSync(STATE, 'utf8').replace(/^export\s+/gm, '');
    const aliases = stateImport[1].split(',').map((s) => s.trim()).filter(Boolean)
      .map((s) => s.split(/\s+as\s+/)).filter(([name, alias]) => alias && alias !== name)
      .map(([name, alias]) => `const ${alias}=${name};`).join('\n');
    // state.js top-level names become globals of the vm script, as the module bindings would be.
    prelude = `${body}\n${aliases}\n`;
  }
  return prelude + app.replace(/^import [^\n]*\n/gm, '');
}
