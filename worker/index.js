const VERSION = "2.0.0";
const MODELS = ["gemini-3.1-flash-lite", "gemini-3.8-flash"];
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUEST_BYTES = 10 * 1024 * 1024;
const MAX_PROMPT_CHARS = 8000;
const RATE = new Map();

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "")
    .split(",").map(x => x.trim().replace(/\/$/, "")).filter(Boolean);
}
function originAllowed(request, env) {
  const origin = request.headers.get("Origin");
  return !!origin && allowedOrigins(env).includes(origin.replace(/\/$/, ""));
}
function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allow = originAllowed(request, env) ? origin : "";
  const h = {
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400"
  };
  if (allow) h["Access-Control-Allow-Origin"] = allow;
  return h;
}
function json(data, status, cors, extra = {}) {
  return new Response(JSON.stringify(data), {
    status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }
  });
}
function cleanText(value, max) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max);
}
function safeReply(value) {
  return cleanText(value, 24000)
    .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, "")
    .replace(/<[^>]*>/g, "").trim();
}
function rateLimited(request, bucket = "chat", limit = 30) {
  const ip = request.headers.get("CF-Connecting-IP") ||
    (request.headers.get("X-Forwarded-For") || "").split(",").pop().trim() || "unknown";
  const key = bucket + ":" + ip;
  const now = Date.now();
  let entry = RATE.get(key);
  if (!entry || now - entry.start >= WINDOW_MS) entry = { start: now, count: 0 };
  entry.count++;
  RATE.set(key, entry);
  if (RATE.size > 5000) {
    for (const [k, value] of RATE) if (now - value.start >= WINDOW_MS) RATE.delete(k);
  }
  return entry.count > limit;
}
function cleanHistory(history) {
  return (Array.isArray(history) ? history : []).slice(-10).map(m => ({
    role: m?.role === "assistant" ? "model" : "user",
    parts: [{ text: cleanText(m?.content, 4000) }]
  })).filter(m => m.parts[0].text);
}
async function readBody(request) {
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw Object.assign(new Error("अनुरोध का प्रारूप JSON होना चाहिए।"), { status: 415 });
  }
  if (!request.body) throw Object.assign(new Error("अनुरोध खाली है।"), { status: 400 });
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let raw = "", total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_REQUEST_BYTES) {
        await reader.cancel().catch(() => {});
        throw Object.assign(new Error("अनुरोध बहुत बड़ा है।"), { status: 413 });
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  try { return JSON.parse(raw); }
  catch { throw Object.assign(new Error("अनुरोध पढ़ा नहीं जा सका।"), { status: 400 }); }
}

function decodeXml(s){return String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()}
function xmlTag(item,tag){const m=new RegExp('<'+tag+'(?:\s[^>]*)?>([\s\\S]*?)<\\/'+tag+'>','i').exec(item);return m?decodeXml(m[1]):''}
async function parseRss(xml,defaultSource='समाचार',limit=20){
 const items=[],re=/<item>([\s\S]*?)<\/item>/gi;let m;
 while((m=re.exec(xml))&&items.length<limit){
  const item=m[1],title=xmlTag(item,'title'),link=xmlTag(item,'link'),description=xmlTag(item,'description'),published=xmlTag(item,'pubDate'),source=/<source[^>]*>([\s\S]*?)<\/source>/i.exec(item);
  if(!title||!/^https?:\/\//i.test(link))continue;
  items.push({title,description:description.slice(0,500),url:link,source:source?decodeXml(source[1]):defaultSource,published});
 }
 return items;
}
async function rssFeed(url,source,limit=20){
 const r=await fetch(url,{headers:{'Accept':'application/rss+xml, application/xml, text/xml','User-Agent':'GopalTiwariNoharAI/1.0 RSS reader'},signal:AbortSignal.timeout(7500),cf:{cacheTtl:60,cacheEverything:true}});
 if(!r.ok)throw new Error(source+' RSS unavailable');
 return parseRss(await r.text(),source,limit);
}
async function googleNews(query,hl='hi',gl='IN',ceid='IN:hi',limit=12){
 const url='https://news.google.com/rss/search?q='+encodeURIComponent(query)+'&hl='+hl+'&gl='+gl+'&ceid='+encodeURIComponent(ceid);
 const r=await fetch(url,{headers:{'Accept':'application/rss+xml, application/xml, text/xml'},signal:AbortSignal.timeout(7000),cf:{cacheTtl:60,cacheEverything:true}});
 if(!r.ok)throw new Error('Google News RSS unavailable');
 return parseRss(await r.text(),'Google News',limit);
}
const FOREX_NEWS_TERMS=/रुपया|रुपये|रुपए|डॉलर|विदेशी मुद्रा|फॉरेक्स|मुद्रा बाजार|मुद्रा|करेंसी|currency|forex|usd|eur|gbp|jpy|येन|पाउंड|exchange rate|आरबीआई.*डॉलर|रिजर्व बैंक.*रुपया/i;
const SHARE_NEWS_TERMS=/शेयर|स्टॉक|निफ्टी|सेंसेक्स|एनएसई|बीएसई|ipo|इक्विटी|मार्केट|बाजार|share market|stock market|sensex|nifty|equity|shares/i;
async function scrapeHindiNewsPage(url,source,limit=20,terms=FOREX_NEWS_TERMS){
 const r=await fetch(url,{headers:{'Accept':'text/html,application/xhtml+xml','User-Agent':'Mozilla/5.0 (compatible; GopalTiwariNoharAI/1.0)'},signal:AbortSignal.timeout(7500),cf:{cacheTtl:60,cacheEverything:true}});
 if(!r.ok)throw new Error(source+' page unavailable');
 const html=await r.text(),items=[],seen=new Set(),re=/<a\b[^>]*href\s*=\s*[\"']([^\"']+)[\"'][^>]*>([\s\S]*?)<\/a>/gi;let m;
 while((m=re.exec(html))&&items.length<limit){
  const title=decodeXml(m[2]),href=decodeXml(m[1]);if(title.length<18||!terms.test(title))continue;
  let link;try{link=new URL(href,url).href}catch{continue}
  if(!/^https?:\/\//i.test(link)||seen.has(link))continue;
  const parsed=new URL(link),host=parsed.hostname;
  if(!host.endsWith('moneycontrol.com')&&!host.endsWith('goodreturns.in')&&!host.endsWith('webdunia.com'))continue;
  if(!/\/(news|stock-market)\//.test(parsed.pathname)||/\/(tags|topic)\//.test(parsed.pathname))continue;
  seen.add(link);items.push({title,description:'',url:link,source,published:''});
 }
 return items;
}
async function marketRssNews(category,dateRange=null){
 if(dateRange){
  const base=NEWS_TOPICS[category]||NEWS_TOPICS.india,query=base.replace(/\s+when:\d+d\b/g,'');
  let items=[];
  try{items=await googleNews(`${query} after:${dateRange.from} before:${dateRange.to}`,'hi','IN','IN:hi',30)}catch{}
  if(category==='forexonly')items=items.filter(x=>FOREX_NEWS_TERMS.test(x.title+' '+x.description));
  if(!items.length){
   const feeds=category==='forexonly'?[['https://hindi.moneycontrol.com/news/rss/feeds/markets.xml','Moneycontrol हिंदी'],['https://hindi.goodreturns.in/rss/feeds/hindi-money-news-fb.xml','Goodreturns हिंदी'],['https://hindi.business-standard.com/rss/economy/finance.xml','Business Standard हिंदी']]:[['https://hindi.business-standard.com/rss/markets/share-market.xml','Business Standard हिंदी'],['https://hindi.business-standard.com/rss/markets/stock-market.xml','Business Standard हिंदी'],['https://api.livehindustan.com/feeds/rss/business/share-market/rssfeed.xml','Live Hindustan हिंदी'],['https://hindi.moneycontrol.com/news/rss/feeds/markets.xml','Moneycontrol हिंदी']];
   const results=await Promise.allSettled(feeds.map(([url,source])=>rssFeed(url,source,30)));
   const fromMs=Date.parse(dateRange.from+'T00:00:00Z'),toMs=Date.parse(dateRange.to+'T00:00:00Z');
   items=results.flatMap(x=>x.status==='fulfilled'?x.value:[]).filter(x=>{const published=Date.parse(x.published||'');return Number.isFinite(published)&&published>=fromMs&&published<toMs;});
   if(category==='forexonly')items=items.filter(x=>FOREX_NEWS_TERMS.test(x.title+' '+x.description));
  }
  const seen=new Set();return items.filter(x=>{if(seen.has(x.url))return false;seen.add(x.url);return true}).slice(0,30);
 }
 const shareFeeds=[
  ['https://hindi.business-standard.com/rss/markets/share-market.xml','Business Standard हिंदी'],
  ['https://hindi.business-standard.com/rss/markets/stock-market.xml','Business Standard हिंदी'],
  ['https://hindi.business-standard.com/rss/markets.xml','Business Standard हिंदी'],
  ['https://api.livehindustan.com/feeds/rss/business/share-market/rssfeed.xml','Live Hindustan हिंदी'],
  ['https://hindi.moneycontrol.com/news/rss/feeds/markets.xml','Moneycontrol हिंदी']
 ];
 const forexFeeds=[
  ['https://hindi.moneycontrol.com/news/rss/feeds/markets.xml','Moneycontrol हिंदी'],
  ['https://hindi.goodreturns.in/rss/feeds/hindi-money-news-fb.xml','Goodreturns हिंदी'],
  ['https://hindi.business-standard.com/rss/economy/finance.xml','Business Standard हिंदी'],
  ['https://hindi.business-standard.com/rss/markets.xml','Business Standard हिंदी']
 ];
 const feeds=category==='forexonly'?forexFeeds:shareFeeds;
 const results=await Promise.allSettled(feeds.map(([url,source])=>rssFeed(url,source,20)));
 let items=results.flatMap(x=>x.status==='fulfilled'?x.value:[]);
 if(category==='sharemarket'&&items.length<3){
  const pages=await Promise.allSettled([scrapeHindiNewsPage('https://hindi.moneycontrol.com/news/markets','Moneycontrol हिंदी',20,SHARE_NEWS_TERMS),scrapeHindiNewsPage('https://hindi.webdunia.com/stock-market/rss','Webdunia हिंदी',20,SHARE_NEWS_TERMS)]);
  items.push(...pages.flatMap(x=>x.status==='fulfilled'?x.value:[]));
 }
 if(category==='forexonly'){
  items=items.filter(x=>FOREX_NEWS_TERMS.test(x.title+' '+x.description));
  if(items.length<1){
   const pages=await Promise.allSettled([
    scrapeHindiNewsPage('https://hindi.moneycontrol.com/news/markets/rupee','Moneycontrol हिंदी'),
    scrapeHindiNewsPage('https://hindi.goodreturns.in/topic/forex-market/','Goodreturns हिंदी')
   ]);
   items=pages.flatMap(x=>x.status==='fulfilled'?x.value:[]);
  }
 }
 const seen=new Set();
 items=items.filter(x=>{const k=x.url;if(seen.has(k))return false;seen.add(k);return true;});
 if(items.length>=(category==='forexonly'?1:3))return items.slice(0,20);
 const query=NEWS_TOPICS[category]||NEWS_TOPICS.india;
 try{
  const extra=await googleNews(query,'hi','IN','IN:hi',20);
  const filtered=category==='forexonly'?extra.filter(x=>FOREX_NEWS_TERMS.test(x.title+' '+x.description)):extra;
  for(const item of filtered){if(!seen.has(item.url)){seen.add(item.url);items.push(item)}}
 }catch{}
 if(!items.length)throw new Error('No Hindi market news feeds available');
 return items.slice(0,20);
}
const NEWS_TOPICS={india:'India latest news Hindi',business:'India business economy latest news',markets:'India stock market NSE BSE latest news',world:'world latest news Hindi',technology:'technology AI latest news',forex:'India stock market NSE Nifty Sensex today rise fall; Indian rupee USD INR forex market today; global forex currencies dollar euro yen gold market news',events:'India today RBI meeting speech press conference economic calendar central bank policy; US Federal Reserve today meeting speech economic data; global central bank speeches meetings',rajasthan:'Rajasthan Jaipur latest news today economy business markets',sharemarket:'(शेयर बाजार OR शेयर मार्केट OR भारतीय शेयर बाजार OR निफ्टी OR सेंसेक्स OR NSE OR BSE) when:1d',forexonly:'(विदेशी मुद्रा OR फॉरेक्स OR मुद्रा बाजार OR रुपया डॉलर OR डॉलर रुपया OR आरबीआई विदेशी मुद्रा OR विदेशी मुद्रा बाजार) when:1d'};

const MARKET_QUOTE_SYMBOLS = {
 india:[["^NSEI","Nifty 50","INR"],["^NSEBANK","Bank Nifty","INR"],["^BSESN","Sensex","INR"],["RELIANCE.NS","Reliance Industries","INR"],["TCS.NS","TCS","INR"],["HDFCBANK.NS","HDFC Bank","INR"],["ICICIBANK.NS","ICICI Bank","INR"],["INFY.NS","Infosys","INR"],["SBIN.NS","SBI","INR"],["BHARTIARTL.NS","Bharti Airtel","INR"],["ITC.NS","ITC","INR"],["LT.NS","Larsen & Toubro","INR"],["AXISBANK.NS","Axis Bank","INR"],["KOTAKBANK.NS","Kotak Mahindra Bank","INR"],["WIPRO.NS","Wipro","INR"],["TATAMOTORS.NS","Tata Motors","INR"],["SUNPHARMA.NS","Sun Pharma","INR"],["MARUTI.NS","Maruti Suzuki","INR"],["BAJFINANCE.NS","Bajaj Finance","INR"],["ASIANPAINT.NS","Asian Paints","INR"],["HINDUNILVR.NS","Hindustan Unilever","INR"]],
 forex:[["EURUSD=X","EUR/USD","USD"],["GBPUSD=X","GBP/USD","USD"],["JPY=X","USD/JPY","JPY"],["INR=X","USD/INR","INR"],["AUDUSD=X","AUD/USD","USD"],["GC=F","Gold (XAU)","USD"],["SI=F","Silver (XAG)","USD"]]
};
async function yahooChartQuote(symbol,name,currency){
 const path="/v8/finance/chart/"+encodeURIComponent(symbol)+"?range=1d&interval=5m";
 const hosts=["query1.finance.yahoo.com","query2.finance.yahoo.com"];
 let lastError=null;
 for(const host of hosts){
  try{
   const response=await fetch("https://"+host+path,{headers:{"Accept":"application/json","User-Agent":"Mozilla/5.0 (compatible; GopalTiwariNoharAI/1.0)"},signal:AbortSignal.timeout(7000),cf:{cacheTtl:60,cacheEverything:true}});
   if(!response.ok)throw new Error("Quote source HTTP "+response.status);
   const payload=await response.json(),result=payload?.chart?.result?.[0],meta=result?.meta;
   if(payload?.chart?.error||!meta)throw new Error("Quote unavailable");
   const closes=result?.indicators?.quote?.[0]?.close||[],lastClose=[...closes].reverse().find(v=>Number.isFinite(v));
   const price=Number.isFinite(meta.regularMarketPrice)?meta.regularMarketPrice:lastClose;
   if(!Number.isFinite(price)||price<=0)throw new Error("Price missing or invalid");
   const previous=Number.isFinite(meta.chartPreviousClose)?meta.chartPreviousClose:(Number.isFinite(meta.previousClose)?meta.previousClose:null);
   const change=Number.isFinite(previous)&&previous>0?price-previous:null;
   const timestamp=Number.isFinite(meta.regularMarketTime)?meta.regularMarketTime:(result.timestamp||[]).slice(-1)[0]||null;
   if(!Number.isFinite(timestamp)||timestamp<=0)throw new Error("Quote timestamp missing");
   return {symbol,name,price,previousClose:previous,change,changePercent:change!==null?change/previous*100:null,currency:meta.currency||currency,timestamp:new Date(timestamp*1000).toISOString(),marketState:meta.marketState||"UNKNOWN",providerHost:host};
  }catch(error){lastError=error;}
 }
 throw lastError||new Error("All free quote sources unavailable");
}
async function getMarketQuotes(market){
 const symbols=MARKET_QUOTE_SYMBOLS[market],results=await Promise.allSettled(symbols.map(([symbol,name,currency])=>yahooChartQuote(symbol,name,currency)));
 const items=results.flatMap(r=>r.status==="fulfilled"?[r.value]:[]);
 return {market,source:"Yahoo Finance",disclaimer:"मुफ़्त, अनौपचारिक और विलंबित/संकेतात्मक डेटा; एक्सचेंज का आधिकारिक real-time feed नहीं।",updatedAt:new Date().toISOString(),items,unavailable:symbols.length-items.length};
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      if (!originAllowed(request, env)) return json({ error: "यह ऐप पता स्वीकार नहीं है।" }, 403, cors);
      return new Response(null, { status: 204, headers: cors });
    }
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, version: VERSION, providers: { gemini: Boolean(env.GEMINI_API_KEY) } }, 200, cors);
    }
    if (url.pathname === "/api/quotes" && request.method === "GET") {
      if (!originAllowed(request, env)) return json({ error: "केवल आधिकारिक ऐप से अनुरोध स्वीकार हैं।" }, 403, cors);
      if (rateLimited(request, "quotes", 30)) return json({ error: "भाव अनुरोध की सीमा पूरी हो गई। थोड़ी देर बाद फिर कोशिश करें।" }, 429, cors);
      const market=String(url.searchParams.get("market")||"");
      if(!Object.prototype.hasOwnProperty.call(MARKET_QUOTE_SYMBOLS,market))return json({error:"बाज़ार का नाम सही नहीं है।"},400,cors);
      try{const data=await getMarketQuotes(market);if(!data.items.length)return json({error:"इस समय मुफ़्त भाव स्रोत से कोई सत्यापित quote नहीं मिला।",source:data.source,unavailable:data.unavailable},502,cors);return json(data,200,cors,{"Cache-Control":"public, max-age=30, stale-while-revalidate=60"});}
      catch{return json({error:"मुफ़्त भाव स्रोत अभी उपलब्ध नहीं है। थोड़ी देर बाद फिर कोशिश करें।"},502,cors);}
    }
    if (url.pathname === "/api/news" && request.method === "GET") {
      if (!originAllowed(request, env)) return json({ error: "केवल आधिकारिक ऐप से अनुरोध स्वीकार हैं।" }, 403, cors);
      if (rateLimited(request, "news", 60)) return json({ error: "समाचार अनुरोध की सीमा पूरी हो गई। थोड़ी देर बाद कोशिश करें।" }, 429, cors);
      const category=String(url.searchParams.get("category")||"india");
      const from=url.searchParams.get("from"),to=url.searchParams.get("to");let dateRange=null;
      if(from||to){const valid=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||"")&&!Number.isNaN(Date.parse(s+"T00:00:00Z"));if(!valid(from)||!valid(to)||Date.parse(to+"T00:00:00Z")<=Date.parse(from+"T00:00:00Z")||Date.parse(to+"T00:00:00Z")-Date.parse(from+"T00:00:00Z")>8*86400000)return json({error:"समाचार की तारीख़ सही नहीं है।"},400,cors);dateRange={from,to};}
      try{return json({category,from:from||null,to:to||null,updatedAt:new Date().toISOString(),items:await marketRssNews(category,dateRange)},200,cors,{"Cache-Control":"public, max-age=60, stale-while-revalidate=120"});}
      catch{return json({error:"हिंदी बाजार समाचार स्रोत अभी उपलब्ध नहीं हैं। कृपया थोड़ी देर बाद फिर कोशिश करें।"},502,cors);}
    }
    if (url.pathname === "/api/search" && request.method === "GET") {
      if (!originAllowed(request, env)) return json({ error: "केवल आधिकारिक ऐप से अनुरोध स्वीकार हैं।" }, 403, cors);
      if (rateLimited(request, "search", 20)) return json({ error: "लाइव खोज की सीमा पूरी हो गई। थोड़ी देर बाद कोशिश करें।" }, 429, cors);
      const q=cleanText(url.searchParams.get("q"),180).trim();
      if(!q)return json({error:"खोजने के लिए सवाल लिखें।"},400,cors);
      try{return json({query:q,items:await googleNews(q+" latest news","en","IN","IN:en",6)},200,cors,{"Cache-Control":"public, max-age=180, stale-while-revalidate=300"});}
      catch{return json({error:"लाइव खोज अभी उपलब्ध नहीं है।"},502,cors);}
    }
    if (url.pathname === "/api/models" && request.method === "GET") {
      const models = env.GEMINI_API_KEY ? [{ id: "auto", label: "Auto · Gemini Flash", provider: "Gemini", available: true }] : [];
      return json({ models }, 200, cors);
    }
    if (url.pathname === "/api/image" && request.method === "POST") {
      if (!originAllowed(request, env)) return json({ error: "केवल आधिकारिक ऐप से आए अनुरोध स्वीकार हैं।" }, 403, cors);
      return json({ error: "तस्वीर बनाने वाला मॉडल Gemini API के मुफ़्त tier में उपलब्ध नहीं है। कोई paid request नहीं भेजी गई।" }, 503, cors);
    }
    if (request.method === "GET" && env.ASSETS) return env.ASSETS.fetch(request);
    if (request.method !== "POST") return json({ error: "यह रास्ता उपलब्ध नहीं है।" }, 404, cors);
    if (!originAllowed(request, env)) return json({ error: "केवल आधिकारिक ऐप से आए अनुरोध स्वीकार हैं।" }, 403, cors);
    if (rateLimited(request, "chat", 30)) return json({ error: "बहुत जल्दी-जल्दी सवाल भेजे गए। 15 मिनट बाद फिर कोशिश करें।" }, 429, cors);
    if (!env.GEMINI_API_KEY) return json({ error: "Cloudflare पर Gemini API key सेट नहीं है।" }, 503, cors);

    let body;
    try { body = await readBody(request); }
    catch (e) { return json({ error: e.message || "अनुरोध गलत है।" }, e.status || 400, cors); }
    const prompt = cleanText(body?.prompt, MAX_PROMPT_CHARS).trim();
    if (!prompt) return json({ error: "कृपया पहले अपना सवाल लिखें।" }, 400, cors);
    if (String(body.prompt || "").length > MAX_PROMPT_CHARS) {
      return json({ error: "सवाल बहुत लंबा है। कृपया 8,000 अक्षरों से छोटा सवाल भेजें।" }, 413, cors);
    }
    const history = cleanHistory(body.history);
    const attachments = Array.isArray(body.attachments) ? body.attachments : [];
    if (!history.length && !attachments.length && /^(hi|hello|hey|hiya|namaste|नमस्ते|नमस्कार|हेलो|हाय)[.!?\s🙏😊]*$/i.test(prompt)) {
      return json({ reply: "नमस्ते! 😊 बताइए, मैं आपकी क्या मदद करूँ?", sources: [], notice: "" }, 200, cors, {
        "X-AI-Provider": "instant", "X-AI-Model": "greeting-fast-path"
      });
    }
    const parts = [{ text: prompt }];
    for (const file of attachments.slice(0, 3)) {
      if (file?.type === "image" && typeof file.data === "string" &&
          file.data.length <= 8_000_000 &&
          ["image/jpeg", "image/png", "image/webp"].includes(file.mimeType)) {
        parts.push({ inlineData: { mimeType: file.mimeType, data: file.data } });
      } else if (file?.type === "pdf_text" && typeof file.text === "string") {
        parts.push({ text: "\nPDF " + cleanText(file.name, 100) + ":\n" + cleanText(file.text, 50000) });
      }
    }
    const contents = history.concat([{ role: "user", parts }]);
    let lastStatus = 503;
    for (const model of MODELS) {
      let upstream, data;
      try {
        upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" +
          model + ":generateContent", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          signal: AbortSignal.timeout(25000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: "You are Gopal Tiwari Nohar AI. Reply in natural Hindi, English or Hinglish matching the user. Be accurate and clear. Never invent live prices. Finance and Forex content is educational, not financial advice. Never ask for passwords, OTPs or bank details." }] },
            contents,
            generationConfig: { temperature: 0.5, maxOutputTokens: 1200 }
          })
        });
        data = await upstream.json().catch(() => ({}));
      } catch {
        lastStatus = 502;
        continue;
      }
      if (upstream.ok) {
        const reply = safeReply((data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join(""));
        if (!reply) return json({ error: "AI से खाली जवाब मिला। दोबारा कोशिश करें।" }, 502, cors);
        return json({ reply, sources: [], notice: body.webSearch ? "इस Worker में web search अभी configure नहीं है।" : "" }, 200, cors, {
          "X-AI-Provider": "gemini", "X-AI-Model": model
        });
      }
      lastStatus = upstream.status === 429 ? 429 : 502;
      if (![429, 500, 502, 503, 504].includes(upstream.status)) break;
    }
    const message = lastStatus === 429
      ? "AI सेवा की सीमा पूरी हो गई है। थोड़ी देर बाद कोशिश करें।"
      : "AI सेवा अभी जवाब नहीं दे रही। Gemini key और इंटरनेट जाँचें, फिर कोशिश करें।";
    return json({ error: message }, lastStatus, cors);
  }
};
