const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const required = ['index.html','app.js','menu.js','service-worker.js','manifest.webmanifest','icon.svg','server.js','render.yaml','scripts/build-www.js'];
for (const file of required) if (!fs.existsSync(path.join(root,file))) throw new Error('Missing required file: '+file);
const manifest=JSON.parse(read('manifest.webmanifest'));
for(const icon of manifest.icons||[])if(!fs.existsSync(path.join(root,icon.src)))throw new Error('Manifest icon missing: '+icon.src);
const sw=read('service-worker.js');
const list=sw.match(/const FILES=\[(.*?)\];/s);
if(!list)throw new Error('Service worker precache list missing');
for(const m of list[1].matchAll(/['"]\.\/(.*?)['"]/g)){if(m[1]&&!fs.existsSync(path.join(root,m[1])))throw new Error('Missing cached asset: '+m[1]);}
const html=read('index.html');
for(const id of ['privacy','about','contact'])if(!html.includes('id="'+id+'"'))throw new Error('Missing info page: '+id);
if(/id="(gkey|qkey|mkey|ckey|okey|wurl|wtok)"/.test(html))throw new Error('Client-side API credentials field still exists');
const app=read('app.js');
if(!app.includes('/api/chat'))throw new Error('Node API route not configured');
for(const file of ['server.js','app.js']){const r=spawnSync(process.execPath,['--check',path.join(root,file)],{encoding:'utf8'});if(r.status!==0)throw new Error(file+' syntax error: '+r.stderr);}
console.log('Release checks passed: Node API, frontend syntax, privacy pages, and PWA cache.');
