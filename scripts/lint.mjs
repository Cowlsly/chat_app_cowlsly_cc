import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const required=['index.html','styles.css','app.js','ui.js','state.js','forward-picker.js','forward-picker.css','message-states.css','brand.css','favicon.svg'];
for(const file of required){const text=await readFile(file,'utf8');if(!text.trim())throw new Error(`${file} is empty`);}
const html=await readFile('index.html','utf8');
for(const marker of ['<main','id="composer"','aria-label','app.js','styles.css']) if(!html.includes(marker)) throw new Error(`Missing required marker: ${marker}`);
for(const file of ['app.js','ui.js','forward-picker.js']){const src=await readFile(file,'utf8');if(src.includes('eval(')) throw new Error(`eval is not allowed (${file})`);}
// Every shipped script must parse; one stray brace stops the whole page.
for(const file of ['app.js','ui.js','state.js','forward-picker.js']){const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(r.status!==0) throw new Error(`${file} has a syntax error:\n${r.stderr}`);}
// escapeHtml() must emit each entity exactly once: a double-encoded &amp;quot; shows as the text "&quot;", and a missing one lets message text become markup.
{const st=await readFile('state.js','utf8');const i=st.indexOf('export function escapeHtml');if(i<0) throw new Error('state.js must export function escapeHtml');const body=st.slice(i,st.indexOf('\n}',i));const bad=body.match(/&amp;(?:quot|lt|gt|#39|amp);/);if(bad) throw new Error(`escapeHtml() double-encodes an entity: ${bad[0]}`);for(const [ch,ent] of [['&','&amp;'],['<','&lt;'],['>','&gt;'],['"','&quot;'],["'",'&#39;']]) if(!body.includes(ent)) throw new Error(`escapeHtml() must map ${ch} to ${ent}`);}
{const app=await readFile('app.js','utf8');if(!/escapeHtml as esc/.test(app)) throw new Error('app.js must render through escapeHtml from state.js');}
console.log('Static lint checks passed.');
