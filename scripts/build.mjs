import {mkdir,copyFile,rm} from 'node:fs/promises';
import {dirname} from 'node:path';
// Every file the static page loads at runtime must be listed here.
// app.js imports ./ui.js and ./state.js, so omitting them breaks the built site.
// tests/build.test.mjs checks that all local references resolve inside dist/.
const files=['index.html','styles.css','app.js','ui.js','state.js','forward-picker.js','forward-picker.css','message-states.css','brand.css','assets/cowlsly-labs-logo.png','favicon.svg','staticwebapp.config.json'];
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const file of files){await mkdir(`dist/${dirname(file)}`,{recursive:true});await copyFile(file,`dist/${file}`);}
console.log(`Built ${files.length} files into dist/`);
