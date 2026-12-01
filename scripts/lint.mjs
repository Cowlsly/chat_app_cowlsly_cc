import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const required=['index.html','styles.css','app.js','ui.js','forward-picker.js','forward-picker.css','message-states.css','favicon.svg'];
for(const file of required){const text=await readFile(file,'utf8');if(!text.trim())throw new Error(`${file} is empty`);}
const html=await readFile('index.html','utf8');
for(const marker of ['<main','id="composer"','aria-label','app.js','styles.css']) if(!html.includes(marker)) throw new Error(`Missing required marker: ${marker}`);
for(const file of ['app.js','ui.js','forward-picker.js']){const src=await readFile(file,'utf8');if(src.includes('eval(')) throw new Error(`eval is not allowed (${file})`);}
// Every shipped script must parse; one stray brace stops the whole page.
for(const file of ['app.js','ui.js','forward-picker.js']){const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(r.status!==0) throw new Error(`${file} has a syntax error:\n${r.stderr}`);}
// esc() must emit each entity once. A double-encoded entity such as &amp;quot; renders as the literal text "&quot;".
{const app=await readFile('app.js','utf8');const line=app.split('\n').find(l=>l.startsWith('const esc='));if(!line) throw new Error('app.js must define const esc=');const bad=line.match(/&amp;(?:quot|lt|gt|#39|amp);/);if(bad) throw new Error(`esc() double-encodes an entity: ${bad[0]}`);}
console.log('Static lint checks passed.');
