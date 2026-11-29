import {readFile} from 'node:fs/promises';
const required=['index.html','styles.css','app.js','ui.js'];
for(const file of required){const text=await readFile(file,'utf8');if(!text.trim())throw new Error(`${file} is empty`);}
const html=await readFile('index.html','utf8');
for(const marker of ['<main','id="composer"','aria-label','app.js','styles.css']) if(!html.includes(marker)) throw new Error(`Missing required marker: ${marker}`);
for(const file of ['app.js','ui.js']){const src=await readFile(file,'utf8');if(src.includes('eval(')) throw new Error(`eval is not allowed (${file})`);}
console.log('Static lint checks passed.');
