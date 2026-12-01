const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const required = ['index.html','inapp-pro-chart.js','app.js','menu.js','chart-academy.js','service-worker.js','manifest.webmanifest','icon.svg','worker/index.js','share-market-data.js','forex-data.js','wrangler.toml','scripts/build-www.js','daily-hub.js'];
const webBuild=read('scripts/build-www.js');
if(!webBuild.includes('"chart-academy.js"'))throw new Error('PWA and Android builds must include Chart Academy');
if(!webBuild.includes('"daily-hub.js"'))throw new Error('PWA and Android builds must include Daily Hub');
for (const file of required) if (!fs.existsSync(path.join(root,file))) throw new Error('Missing required file: '+file);
const vm=require('node:vm');
const courseContext={};
vm.runInNewContext(read('share-market-data.js')+';globalThis.__shareLessons=shareLessons;',courseContext);
if(courseContext.__shareLessons.length!==200)throw new Error('Share market course must contain exactly 200 lessons');
for(const lesson of courseContext.__shareLessons){if(!lesson.title||!lesson.learn||!lesson.examples||!lesson.answer||lesson.options.length<2)throw new Error('Incomplete share lesson: '+lesson.id);}
const shareTitles=courseContext.__shareLessons.map(x=>x.title.trim().toLowerCase());
if(new Set(shareTitles).size!==shareTitles.length)throw new Error('Duplicate Share Market lesson title found');
for(const lesson of courseContext.__shareLessons){if(!Array.isArray(lesson.options)||!lesson.options.includes(lesson.answer))throw new Error('Share quiz answer is not one of its options: '+lesson.title);}
const shareExamples=courseContext.__shareLessons.map(x=>x.examples.replace(/\\s+/g,' ').trim().toLowerCase());
if(new Set(shareExamples).size!==shareExamples.length)throw new Error('Duplicate share-market lesson example found');
const shareReminders=courseContext.__shareLessons.map(x=>x.remember.replace(/\\s+/g,' ').trim().toLowerCase());
if(new Set(shareReminders).size!==shareReminders.length)throw new Error('Duplicate share-market lesson reminder found');
const manifest=JSON.parse(read('manifest.webmanifest'));
for(const icon of manifest.icons||[])if(!fs.existsSync(path.join(root,icon.src)))throw new Error('Manifest icon missing: '+icon.src);
const sw=read('service-worker.js');
const list=sw.match(/const FILES=\[(.*?)\];/s);
if(!list)throw new Error('Service worker precache list missing');
for(const m of list[1].matchAll(/['"]\.\/(.*?)['"]/g)){if(m[1]&&!fs.existsSync(path.join(root,m[1].split('?')[0])))throw new Error('Missing cached asset: '+m[1]);}
const html=read('index.html');
if(!html.includes('data-go="chartAcademy"')||!html.includes('ऑफ़लाइन अध्ययन')||!html.includes('data-s="wiki"'))throw new Error('Offline study shortcuts or Hindi Wikisource search missing');
if(!read('app.js').includes('async function libWiki(more)'))throw new Error('Wikisource search adapter missing');
if(!read('app.js').includes('async function libGoogle(more)')||!read('app.js').includes("filter:'free-ebooks'"))throw new Error('Free Hindi/English Google Books search missing');
if(!read('app.js').includes('async function offlineStudy()')||!html.includes('id="offask"'))throw new Error('Offline local study helper missing');

if(!html.includes('id="newsTimeFilter"')||!read('app.js').includes('gtn15_news_cache_')||!read('app.js').includes('AI हिंदी सारांश'))throw new Error('News time filter, offline cache, or Hindi summary missing');
if(!html.includes('id="news"')||!html.includes('id="newsList"'))throw new Error('Live news UI missing');



if(!html.includes('id="newsTopicChips"')||!html.includes('id="newsSavedToggle"')||!read('app.js').includes("gtn15_news_bookmarks"))throw new Error('News topic tabs or saved bookmarks missing');
for(const cat of ["forex","events","rajasthan"])if(!read('app.js').includes("['"+cat+"'")||!read('worker/index.js').includes(cat+":'"))throw new Error('News category missing: '+cat);
if(!read('app.js').includes('newsRelative')||!read('app.js').includes('मूल खबर खोलें')||!read('app.js').includes('दोबारा कोशिश करें'))throw new Error('News source/time/retry card controls missing');
if(!read('worker/index.js').includes('cacheTtl:60')||!read('worker/index.js').includes('max-age=60')||!read('worker/index.js').includes('stale-while-revalidate'))throw new Error('One-minute news edge cache policy missing');
if(!read('app.js').includes("loadMarketNews(true)},60000)"))throw new Error('One-minute market news refresh missing');

if(!html.includes('id="customInstructions"')||!read('app.js').includes('gtn15_custom_instructions'))throw new Error('Personal instructions missing');
if(!html.includes('id="webSearch"')||!read('app.js').includes('/api/search?q='))throw new Error('Live news chat context missing');
if(!html.includes('id="dailyLearn"')||!read('app.js').includes('const dailyData='))throw new Error('Daily learning missing');
if(!html.includes('id="tpopular"')||!read('app.js').includes('tpopular'))throw new Error('Popular tools UI missing');
if(!html.includes('chart25-search-quiz-v52')||!html.includes('id="chartBookmark"')||!read('chart-academy.js').includes('gtn_chart_bookmarks'))throw new Error('Chart bookmarks missing');
if(!html.includes('id="saveInstructions"')||!read('app.js').includes('saveInstructions'))throw new Error('Personal instructions save missing');
if(!read('app.js').includes('bubbleUser')||!read('app.js').includes('✎ Edit'))throw new Error('Edit and resend UI missing');
if(!read('app.js').includes('renderStarters')||!html.includes('id="q"'))throw new Error('Chat starter prompts missing');
if(!/gtn-ai-shell-v\d+-market-news/.test(read('service-worker.js')))throw new Error('Market news service worker cache version not updated');
for(const id of ['privacy','about','contact'])if(!html.includes('id="'+id+'"'))throw new Error('Missing info page: '+id);
if(/id="(gkey|qkey|mkey|ckey|okey|wurl|wtok)"/.test(html))throw new Error('Client-side API credentials field still exists');
const proChart=fs.readFileSync(path.join(root,'inapp-pro-chart.js'),'utf8');
const app=read('app.js');
if(!app.includes('nohar-ai-api.manjeetsteak.workers.dev')||!app.includes('location.origin'))throw new Error('Cloudflare Worker endpoint not configured');
const forex=read('forex-data.js');
const forexContext={};
vm.runInNewContext(forex+';globalThis.__forexLessons=forexLessons;',forexContext);
if(forexContext.__forexLessons.length!==200)throw new Error('Forex course must contain exactly 200 lessons');
const forexTitles=forexContext.__forexLessons.map(x=>x[0].trim().toLowerCase());
if(new Set(forexTitles).size!==forexTitles.length)throw new Error('Duplicate Forex lesson title found');
const forexBodies=forexContext.__forexLessons.map(x=>String(x[2]).replace(/\s+/g,' ').trim().toLowerCase());
const forexExamples=forexContext.__forexLessons.map(x=>String(x[3]).replace(/\s+/g,' ').trim().toLowerCase());
if(new Set(forexExamples).size!==forexExamples.length)throw new Error('Duplicate Forex lesson example found');
if(new Set(forexBodies).size!==forexBodies.length)throw new Error('Duplicate Forex lesson explanation found');
for(const lesson of forexContext.__forexLessons){if(!lesson[0]||!lesson[2]||!lesson[3]||!lesson[4]||!Array.isArray(lesson[6])||lesson[6].length<2||!lesson[7])throw new Error('Forex lesson missing explanation, example, reminder, quiz or answer: '+lesson[0]);}
for(const lesson of forexContext.__forexLessons){if(!lesson[6].includes(lesson[7]))throw new Error('Forex quiz answer is not one of its options: '+lesson[0]);}
const exactCourseTitleOverlap=shareTitles.filter(t=>forexTitles.includes(t));
if(exactCourseTitleOverlap.length)throw new Error('Share Market and Forex courses contain duplicate lesson titles: '+exactCourseTitleOverlap.join(', '));
if(!html.includes('mailto:Gopalpareeknohar@gmail.com')||!html.includes('ईमेल से Feedback भेजें'))throw new Error('Feedback email contact missing');
if(!html.includes('id="india-stock-search"')||!html.includes('id="india-chips"')||!html.includes('id="india-chart"'))throw new Error('Indian stock search/list/chart UI missing');
if(!html.includes('मुफ़्त फ़ीड देरी से आ सकता है')||!html.includes('पूरी NSE/BSE सूची')||!html.includes('काल्पनिक OHLC डेमो')||!read('chart-academy.js').includes('काल्पनिक OHLC डेटा'))throw new Error('Indian market feed-delay or illustrative OHLC disclosure missing');
if(!app.includes('gtn15_share_cur')||!app.includes('gtn15_fx_cur'))throw new Error('Share and Forex lesson progress must remain separate');
if(!read('app.js').includes("s.onerror=()=>"))throw new Error('TradingView script failure fallback missing');

const appSymbols=['NSE:NIFTY','NSE:BANKNIFTY','BSE:SENSEX','NSE:RELIANCE','NSE:TCS','NSE:HDFCBANK','NSE:ICICIBANK','NSE:INFY','NSE:SBIN','NSE:BHARTIARTL','NSE:ITC','NSE:LT','NSE:AXISBANK','NSE:KOTAKBANK','NSE:WIPRO','NSE:TATAMOTORS','NSE:SUNPHARMA','NSE:MARUTI','NSE:BAJFINANCE','NSE:ASIANPAINT','NSE:HINDUNILVR','FX:EURUSD','FX:GBPUSD','FX:USDJPY','FX_IDC:USDINR','OANDA:XAUUSD','OANDA:XAGUSD','FX:AUDUSD'];
if(!html.includes('id="india-stock-search"')||!app.includes('मिले:')||!app.includes('const rows=MK[k].list.filter'))throw new Error('Indian market stock search missing');
if(!app.includes('gtn15_tts_rate')||!app.includes('speechSynthesis.pause()')||!app.includes('gtn15_tts_voice'))throw new Error('Voice playback controls or voice preference missing');
if(!app.includes('gtn15_start_screen')||!app.includes('gtn15_contrast')||!app.includes('gtn15_letter_space'))throw new Error('Accessibility/start-screen settings missing');
if(!app.includes('gtn15_watchlist')||!app.includes('Position Size कैलकुलेटर')||!app.includes('Risk / Reward कैलकुलेटर'))throw new Error('Market watchlist or risk calculators missing');
if(!app.includes('learnSearch')||!app.includes('lesson-progress')||!app.includes('gtn15_daily_history'))throw new Error('Learning syllabus search/progress/history missing');
if(!html.includes('फॉरेक्स सीखें</b><span>200 पाठ')||!app.includes("'NSE:NIFTY':'Index'")||!app.includes("['Index','Index']")||!app.includes("mkSym.india=sym;render();mkChart('india')"))throw new Error('Indian market sector selection or Forex lesson count UI is stale');
if(!app.includes('chatFolderFilter')||!app.includes('चैट फ़ोल्डर बदलें'))throw new Error('Chat folders missing');
if(!html.includes('id="imageStyle"')||!html.includes('id="imageRatio"')||!app.includes('Aspect ratio/composition'))throw new Error('Image style/size controls missing');
if(!html.includes('id="inAppProChart"')||!html.includes('DEMO DATA')||!html.includes('id="proChartCanvas"'))throw new Error('In-app demo chart UI missing');
if(!app.includes('Forex ट्रेडिंग सेशन (भारतीय समय)')||!app.includes('मुख्य overlap')||!app.includes('EUR/USD')||!app.includes('XAU/USD'))throw new Error('Forex session guide or pair comparison cards missing');
if(!proChart.includes('pointerdown')||!proChart.includes('pinchStart')||proChart.includes('Math.random'))throw new Error('In-app chart touch/zoom or deterministic demo check failed');
if(!app.includes('gtn15_custom_tools')||!app.includes('पुरानी archived चैट बदलें'))throw new Error('Custom tools or explicit import replace confirmation missing');
if(!app.includes('सरल हिंदी')||!app.includes('✂️ छोटा करें')||!app.includes('code-copy'))throw new Error('Quick simplify/shorten prompts or code copy controls missing');
if(!html.includes('home-more')||!html.includes('chat-advanced')||!read('menu.js').includes("top.id='backTop'"))throw new Error('Simplified home/chat controls or back-to-top navigation missing');
if(html.includes('3-AI Combined अभी उपलब्ध नहीं है'))throw new Error('Unavailable AI feature must not be shown as a chat control');
if(app.includes('EQ'+String(1).padStart(4,'0'))||app.includes('Indian Stock '))throw new Error('Fake generated stock placeholders must not be presented as listed securities');

for(const symbol of appSymbols)if(!app.includes(symbol))throw new Error('TradingView symbol missing: '+symbol);

if(html.includes('उदाहरण 1 / 5000')||!html.includes('उदाहरण 1 / 25'))throw new Error('Chart Academy counter placeholder must show 1 / 25');
if(!html.includes('id="webSearchHint"')||!html.includes('Screen Read'))throw new Error('Chat help/disclosure missing');
if(!read('app.js').includes('gtn15_starred_replies')||!read('app.js').includes('✨ सरल हिंदी'))throw new Error('Starred replies or simplify action missing');
if(!read('app.js').includes("typed!=='DELETE'"))throw new Error('Local data wipe must require typed confirmation');
if(!read('app.js').includes('चार्ट दोबारा लोड करें'))throw new Error('TradingView retry fallback missing');
const worker=read('worker/index.js');
if(!html.includes('data-go="marketNews"')||!html.includes('id="marketNews"')||!html.includes('id="marketNewsTabs"')||!html.includes('id="marketNewsList"')||!html.includes('id="marketNewsPeriod"'))throw new Error('Dedicated Hindi Share Market + Forex news section missing');
if(!app.includes("'sharemarket'")||!html.includes('data-market-news="forexonly"')||!app.includes('setInterval(()=>{if(document.visibilityState===\'visible\'&&curScreen===\'marketNews\')loadMarketNews(true)},60000)'))throw new Error('Dedicated market news categories or one-minute auto-refresh missing');
if(!worker.includes('sharemarket:')||!worker.includes('forexonly:')||!worker.includes('max-age=60, stale-while-revalidate=120'))throw new Error('Hindi market news feeds or short cache freshness missing');
if(!worker.includes('function googleNews')||!worker.includes('url.pathname === "/api/news"')||!worker.includes('after:${dateRange.from} before:${dateRange.to}'))throw new Error('Live news API missing');
if(!worker.includes('async function marketRssNews')||!worker.includes('hindi.business-standard.com/rss/markets/share-market.xml')||!worker.includes('api.livehindustan.com/feeds/rss/business/share-market/rssfeed.xml'))throw new Error('Hindi share-market RSS fallbacks missing');
if(!worker.includes('hindi.moneycontrol.com/news/rss/feeds/markets.xml')||!worker.includes('hindi.goodreturns.in/rss/feeds/hindi-money-news-fb.xml')||!worker.includes('FOREX_NEWS_TERMS'))throw new Error('Hindi Forex RSS fallbacks or topic filter missing');
for(const token of ['GEMINI_API_KEY','/health','/api/models','ALLOWED_ORIGINS','MAX_PROMPT_CHARS','rateLimited','safeReply'])if(!worker.includes(token))throw new Error('Worker security/protocol check failed: '+token);
const wrangler=read('wrangler.toml');
if(!wrangler.includes('worker/index.js')||!wrangler.includes('./www'))throw new Error('Cloudflare assets configuration missing');
const charts=read('chart-academy.js');
if(!charts.includes('TOTAL=25')||!charts.includes('PER=1')||!charts.includes('2140'))throw new Error('Chart academy must provide one 2140px example for each of 25 patterns');
const patternNames=[...charts.matchAll(/^\['([^']+)'/gm)].map(m=>m[1]);
if(patternNames.length!==25||new Set(patternNames).size!==25)throw new Error('Chart academy must contain 25 uniquely named patterns');
const shapeTable=charts.match(/const shapes=\[([\s\S]*?)\n \];/);
if(!shapeTable||(shapeTable[1].match(/^ \[\[/gm)||[]).length!==10)throw new Error('Chart academy must define ten pattern-specific chart formations');
const chartElements=new Map();
const fakeElement=()=>({textContent:'',innerHTML:'',disabled:false,hidden:false,scrollTop:0,children:[],addEventListener(type,fn){this['on'+type]=fn;},appendChild(child){this.children.push(child);}});
const chartDocument={getElementById(id){if(!chartElements.has(id))chartElements.set(id,fakeElement());return chartElements.get(id);},createElement(){return fakeElement();}};
const chartContext={document:chartDocument,window:{},URL:{},console};
vm.runInNewContext(charts,chartContext);
chartContext.window.initChartAcademy();
const rendered=new Set();
for(let i=0;i<25;i++){
  const svg=chartElements.get('chartSvg').innerHTML;
  if(!svg.includes('width="2140" height="1200"')||!svg.includes('अध्ययन उदाहरण #'+(i+1)))throw new Error('Chart render failed at example '+(i+1));
  const candles=svg.replace(/<text[\s\S]*?<\/text>/g,'').replace(/<rect width="2140" height="1200" fill="#f7efe8"\/>/,'').replace(/<line x1="120" y1="980" x2="2020" y2="980" stroke="#8c7769" stroke-width="3"\/>/,'');
  if(rendered.has(candles))throw new Error('Duplicate chart geometry at example '+(i+1));
  rendered.add(candles);
  if(i<24)chartElements.get('chartNext').onclick();
}
if(rendered.size!==25)throw new Error('Chart academy must render 25 unique pattern examples');
for(const file of ['app.js','menu.js','chart-academy.js','service-worker.js','forex-data.js','share-market-data.js']){const syntax=spawnSync(process.execPath,['--check',path.join(root,file)],{encoding:'utf8'});if(syntax.status!==0)throw new Error(file+' syntax error: '+syntax.stderr);}
const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:worker,encoding:'utf8'});
if(r.status!==0)throw new Error('Worker syntax error: '+r.stderr);
if(!worker.includes('rateLimited(request, "search", 20)')||!worker.includes('rateLimited(request, "news", 60)')||!worker.includes('startsWith("application/json")'))throw new Error('Worker search/news rate limits or JSON body validation missing');
if(!app.includes('release=()=>URL.revokeObjectURL(u)')||!app.includes('8_500_000')||!app.includes('20*1024*1024'))throw new Error('Attachment cleanup or upload size limits missing');

if(!read('worker/index.js').includes('/api/quotes')||!read('worker/index.js').includes('const path="/v8/finance/chart/"')||!read('worker/index.js').includes('query1.finance.yahoo.com')||!read('worker/index.js').includes('query2.finance.yahoo.com')||!read('worker/index.js').includes('Quote timestamp missing'))throw new Error('Free market quote endpoint/source missing');
if(!read('app.js').includes('/api/quotes?market=')||!read('app.js').includes('quote-row')||!read('app.js').includes('startMarketQuoteRefresh')||!read('app.js').includes('visibilitychange'))throw new Error('Indian/Forex quote display, refresh, or resume handling missing');
if(!read('worker/index.js').includes('query2.finance.yahoo.com')||!read('worker/index.js').includes('All free quote sources unavailable'))throw new Error('Secondary free quote provider fallback missing');
if(!html.includes('ui-clean-v4-news-menu')||!read('service-worker.js').includes('gtn-ai-shell-v70-market-news'))throw new Error('Market news PWA cache version missing');

console.log('Release checks passed: Cloudflare Worker, frontend, privacy pages, and PWA cache.');

const hub=read('daily-hub.js');
if(!worker.includes('मुफ़्त tier में उपलब्ध नहीं है। कोई paid request नहीं भेजी गई।')||!html.includes('id="makeImage" disabled')||hub.includes('400 पाठ'))throw new Error('Paid-only image generation or inaccurate course count regression');

for(const id of ['hubCalc','hubNotes','hubTodo','hubLearn','hubWatch','hubHours','hubWrite','hubDict','hubGuide','hubBackup','hubUpdates','hubCases'])if(!hub.includes("'"+id+"'"))throw new Error('Daily hub section missing: '+id);
for(const feature of ['EMI','नोट सेव करें','आज के काम','क्विज़ शुरू करें','वॉचलिस्ट','ऑफ़लाइन शब्दावली','बैकअप रीस्टोर करें','स्टोरेज अनुमान'])if(!hub.includes(feature))throw new Error('Daily hub feature missing: '+feature);
if(!read('service-worker.js').includes('gtn-ai-shell-v70-market-news')||!read('service-worker.js').includes('daily-hub.js'))throw new Error('Daily hub offline cache not updated');
if(!read('app.js').includes('अपडेट लागू करें')||!read('app.js').includes('कैश रीफ़्रेश')||!read('app.js').includes("reg.addEventListener('updatefound'"))throw new Error('PWA update notice or manual cache refresh controls missing');
if(read('worker/index.js').includes('3-AI Combined'))throw new Error('Unconfigured AI providers must not be advertised');
if(!read('index.html').includes('id="india-ai-analysis"')||!read('index.html').includes('id="forex-ai-analysis"'))throw new Error('Direct India/Forex chart AI analysis controls missing');
if(!read('app.js').includes('gtn15_forex_watchlist')||!read('index.html').includes('india-watchlist-items')||!read('index.html').includes('forex-watchlist-items'))throw new Error('India/Forex watchlists missing');
if(!read('chart-academy.js').includes('gtn_chart_seen')||!read('chart-academy.js').includes('chartQuiz'))throw new Error('Chart learning progress/quiz missing');
if(!read('index.html').includes('id="chartProgress"')||!read('index.html').includes('id="chartQuizBox"'))throw new Error('Chart learning progress UI missing');


// Android/WebView startup performance guard: keep large feature datasets off the
// initial parser path, but keep every asset packaged for offline/native use.
const perfHtml = read('index.html');
const perfApp = read('app.js');
const perfBuild = read('scripts/build-www.js');
const perfSw = read('service-worker.js');
for (const script of ['chart-academy.js', 'inapp-pro-chart.js', 'app.js', 'menu.js']) {
  const re = new RegExp('<script[^>]+src=["\\'][^"\\']*' + script.replace('.', '\\.') + '(?:\\?[^"\\']*)?["\\'][^>]*defer');
  if (!re.test(perfHtml)) throw new Error('Startup script must remain deferred: ' + script);
}
if (/<script[^>]+src=["'][^"']*(?:tools-data|forex-data|share-market-data|daily-hub)\\.js/.test(perfHtml)) {
  throw new Error('Large feature data must not be eagerly parsed at app startup');
}
if (!perfApp.includes("await lazy('./tools-data.js')") || !perfApp.includes("async function initTools()")) {
  throw new Error('Tool catalogue must load on demand when Tools is opened');
}
if (!perfApp.includes("lazy('./share-market-data.js?v=allshares14')") || !perfApp.includes("lazy('./forex-data.js?v=forex200')")) {
  throw new Error('Share/Forex lesson datasets must load on demand');
}
if (!perfApp.includes("requestIdleCallback(load,{timeout:1800})") || !perfApp.includes("setTimeout(load,350)")) {
  throw new Error('Daily Hub must stay off the critical startup path with a fallback');
}
for (const asset of ['tools-data.js', 'forex-data.js', 'share-market-data.js', 'daily-hub.js', 'inapp-pro-chart.js']) {
  if (!perfBuild.includes('"' + asset + '"')) throw new Error('Native/PWA build must package feature asset: ' + asset);
  if (!perfSw.includes("'" + asset)) throw new Error('Offline cache must retain feature asset: ' + asset);
}
