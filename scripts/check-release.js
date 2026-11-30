const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const required = ['index.html','app.js','menu.js','chart-academy.js','service-worker.js','manifest.webmanifest','icon.svg','worker/index.js','share-market-data.js','forex-data.js','wrangler.toml','scripts/build-www.js'];
for (const file of required) if (!fs.existsSync(path.join(root,file))) throw new Error('Missing required file: '+file);
const vm=require('node:vm');
const courseContext={};
vm.runInNewContext(read('share-market-data.js')+';globalThis.__shareLessons=shareLessons;',courseContext);
if(courseContext.__shareLessons.length!==200)throw new Error('Share market course must contain exactly 200 lessons');
for(const lesson of courseContext.__shareLessons){if(!lesson.title||!lesson.learn||!lesson.examples||!lesson.answer||lesson.options.length<2)throw new Error('Incomplete share lesson: '+lesson.id);}
const manifest=JSON.parse(read('manifest.webmanifest'));
for(const icon of manifest.icons||[])if(!fs.existsSync(path.join(root,icon.src)))throw new Error('Manifest icon missing: '+icon.src);
const sw=read('service-worker.js');
const list=sw.match(/const FILES=\[(.*?)\];/s);
if(!list)throw new Error('Service worker precache list missing');
for(const m of list[1].matchAll(/['"]\.\/(.*?)['"]/g)){if(m[1]&&!fs.existsSync(path.join(root,m[1].split('?')[0])))throw new Error('Missing cached asset: '+m[1]);}
const html=read('index.html');
for(const id of ['privacy','about','contact'])if(!html.includes('id="'+id+'"'))throw new Error('Missing info page: '+id);
if(/id="(gkey|qkey|mkey|ckey|okey|wurl|wtok)"/.test(html))throw new Error('Client-side API credentials field still exists');
const app=read('app.js');
if(!app.includes('nohar-ai-api.manjeetsteak.workers.dev')||!app.includes('location.origin'))throw new Error('Cloudflare Worker endpoint not configured');
const forex=read('forex-data.js');
const forexContext={};
vm.runInNewContext(forex+';globalThis.__forexLessons=forexLessons;',forexContext);
if(forexContext.__forexLessons.length!==200)throw new Error('Forex course must contain exactly 200 lessons');
for(const lesson of forexContext.__forexLessons){if(!lesson[0]||!lesson[2]||!lesson[3]||!lesson[8]||!Array.isArray(lesson[9])||lesson[9].length<1)throw new Error('Forex lesson missing explanation, example, summary or sources: '+lesson[0]);}
const appSymbols=['NSE:NIFTY','NSE:BANKNIFTY','BSE:SENSEX','BSE:BANKEX','NSE:RELIANCE','NSE:TCS','NSE:HDFCBANK','NSE:ICICIBANK','NSE:INFY','FX:EURUSD','FX:GBPUSD','FX:USDJPY','FX_IDC:USDINR','OANDA:XAUUSD','OANDA:XAGUSD','FX:AUDUSD'];
for(const symbol of appSymbols)if(!app.includes(symbol))throw new Error('TradingView symbol missing: '+symbol);

const worker=read('worker/index.js');
for(const token of ['GEMINI_API_KEY','/health','/api/models','ALLOWED_ORIGINS','MAX_PROMPT_CHARS','rateLimited','safeReply'])if(!worker.includes(token))throw new Error('Worker security/protocol check failed: '+token);
const wrangler=read('wrangler.toml');
if(!wrangler.includes('worker/index.js')||!wrangler.includes('./www'))throw new Error('Cloudflare assets configuration missing');
const charts=read('chart-academy.js');
if(!charts.includes('TOTAL=5000')||!charts.includes('PER=200')||!charts.includes('2140'))throw new Error('Chart academy must provide 5000 distinct 2140px examples');
for(const file of ['app.js','menu.js','chart-academy.js','service-worker.js','forex-data.js','share-market-data.js']){const syntax=spawnSync(process.execPath,['--check',path.join(root,file)],{encoding:'utf8'});if(syntax.status!==0)throw new Error(file+' syntax error: '+syntax.stderr);}
const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:worker,encoding:'utf8'});
if(r.status!==0)throw new Error('Worker syntax error: '+r.stderr);
console.log('Release checks passed: Cloudflare Worker, frontend, privacy pages, and PWA cache.');
