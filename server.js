'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const VERSION = '1.0.0';
const ROOT = path.resolve(__dirname);
const MAX_BODY = 10 * 1024 * 1024;
const MAX_PROMPT = 8000;
const WINDOW_MS = 15 * 60 * 1000;
const rate = new Map();
const PUBLIC_FILES = new Set(['index.html','app.js','api-config.js','menu.js','service-worker.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','forex-data.js','share-market-data.js','tools-data.js']);
const MIME = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp' };

function allowedOrigins() {
  return (process.env.ALLOWED_ORIGINS || process.env.APP_ORIGIN || '')
    .split(',').map(x => x.trim().replace(/\/$/, '')).filter(Boolean)
    .concat(['capacitor://localhost','http://localhost','https://localhost']);
}
function cors(req, res) {
  const origin = req.headers.origin || '';
  res.setHeader('Vary', 'Origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (origin && allowedOrigins().includes(origin.replace(/\/$/, ''))) res.setHeader('Access-Control-Allow-Origin', origin);
  return !origin || allowedOrigins().includes(origin.replace(/\/$/, ''));
}
function send(res, status, data, extra={}) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', ...extra });
  res.end(JSON.stringify(data));
}
function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, max);
}
function safeReply(value) {
  return clean(value, 24000).replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '').replace(/<[^>]*>/g, '').trim();
}
function clientIp(req) {
  // Only trust forwarding headers when the hosting platform is configured as a trusted proxy.
  return process.env.TRUST_PROXY === 'true' ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown' : req.socket.remoteAddress || 'unknown';
}
function limited(req) {
  const ip = clientIp(req), now = Date.now();
  let item = rate.get(ip);
  if (!item || now - item.start >= WINDOW_MS) item = { start: now, count: 0 };
  item.count++; rate.set(ip, item);
  if (rate.size > 5000) for (const [key, value] of rate) if (now - value.start >= WINDOW_MS) rate.delete(key);
  return item.count > 30;
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '', size = 0, tooLarge = false;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) { if (!tooLarge) reject(Object.assign(new Error('अनुरोध बहुत बड़ा है।'), { status:413 })); tooLarge = true; return; }
      if (!tooLarge) raw += chunk;
    });
    req.on('end', () => {
      if (tooLarge) return;
      try { resolve(JSON.parse(raw || '{}')); }
      catch { reject(Object.assign(new Error('अनुरोध पढ़ा नहीं जा सका।'), { status:400 })); }
    });
    req.on('error', reject);
  });
}
function historyItems(history) {
  return (Array.isArray(history) ? history : []).slice(-10).map(m => ({
    role: m?.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: clean(m?.content, 4000) }]
  })).filter(m => m.parts[0].text);
}
async function gemini(contents, key, options={}) {
  const models = options.image ? ['gemini-3.1-flash-image'] : ['gemini-3.1-flash-lite','gemini-3.8-flash'];
  let last = 502;
  for (const model of models) {
    let response, data;
    try {
      response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
        method:'POST', headers:{'Content-Type':'application/json','x-goog-api-key':key}, signal:AbortSignal.timeout(options.image ? 90000 : 25000),
        body:JSON.stringify(options.image ? {
          contents:[{role:'user',parts:[{text:'Generate one high-quality image for this request. Return an image, not only a description. Prompt: '+options.prompt}]}],
          generationConfig:{responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:'1:1',imageSize:'1K'}}
        } : {
          systemInstruction:{parts:[{text:'You are Gopal Tiwari Nohar AI. Reply in natural Hindi, English or Hinglish matching the user. Be accurate and clear. Never invent live prices. Finance and Forex content is educational, not financial advice. Never ask for passwords, OTPs or bank details.'}]},
          contents, generationConfig:{temperature:0.5,maxOutputTokens:1200}
        })
      });
      data = await response.json().catch(()=>({}));
    } catch { last=502; continue; }
    if (response.ok) return { model, data };
    last = response.status === 429 ? 429 : 502;
    if (![429,500,502,503,504].includes(response.status)) break;
  }
  throw Object.assign(new Error(last === 429 ? 'AI सेवा की सीमा पूरी हो गई है। थोड़ी देर बाद कोशिश करें।' : 'AI सेवा अभी जवाब नहीं दे रही। Gemini key और इंटरनेट जाँचें, फिर कोशिश करें।'), { status:last });
}
async function api(req, res, pathname) {
  const key = process.env.GEMINI_API_KEY;
  if (pathname === '/health' && req.method === 'GET') return send(res,200,{ok:true,version:VERSION,providers:{gemini:Boolean(key)}});
  if (pathname === '/api/models' && req.method === 'GET') return send(res,200,{models:key?[{id:'auto',label:'Auto · Gemini Flash',provider:'Gemini',available:true}]:[],unavailable:[{id:'groq',label:'Groq',reason:'अभी configure नहीं है।'},{id:'mistral',label:'Mistral',reason:'अभी configure नहीं है।'},{id:'cerebras',label:'Cerebras',reason:'अभी configure नहीं है।'},{id:'openrouter',label:'OpenRouter',reason:'अभी configure नहीं है।'},{id:'combined',label:'3-AI Combined',reason:'तीन AI providers अभी उपलब्ध नहीं हैं।'}]});
  if (!['/','/api/image'].includes(pathname) || req.method !== 'POST') return send(res,404,{error:'यह रास्ता उपलब्ध नहीं है।'});
  if (limited(req)) return send(res,429,{error:'बहुत जल्दी-जल्दी अनुरोध भेजे गए। थोड़ी देर बाद कोशिश करें।'});
  if (!key) return send(res,503,{error:'Node server पर Gemini API key configure नहीं है।'});
  let body;
  try { body=await readJson(req); } catch(e) { return send(res,e.status||400,{error:e.message||'अनुरोध गलत है।'}); }
  if (pathname === '/api/image') {
    const prompt=clean(body.prompt,3000).trim();
    if (!prompt) return send(res,400,{error:'तस्वीर का विवरण लिखें।'});
    try {
      const result=await gemini([],key,{image:true,prompt});
      const parts=result.data.candidates?.[0]?.content?.parts||[];
      const img=parts.find(p=>p.inlineData?.data && /^image\/(png|jpeg|webp)$/.test(p.inlineData.mimeType||''));
      if (!img) return send(res,502,{error:'AI ने इस बार तस्वीर नहीं लौटाई। अलग विवरण देकर दोबारा कोशिश करें।'});
      return send(res,200,{image:img.inlineData.data,mimeType:img.inlineData.mimeType,text:clean(parts.filter(p=>p.text).map(p=>p.text).join('\n'),1000)});
    } catch(e) { return send(res,e.status||502,{error:e.name==='TimeoutError'?'तस्वीर बनाने में समय लग गया। दोबारा कोशिश करें।':e.message}); }
  }
  const prompt=clean(body.prompt,MAX_PROMPT).trim();
  if (!prompt) return send(res,400,{error:'कृपया पहले अपना सवाल लिखें।'});
  if (String(body.prompt||'').length>MAX_PROMPT) return send(res,413,{error:'सवाल बहुत लंबा है। कृपया 8,000 अक्षरों से छोटा सवाल भेजें।'});
  const history=historyItems(body.history), attachments=Array.isArray(body.attachments)?body.attachments:[];
  if (!history.length && !attachments.length && /^(hi|hello|hey|hiya|namaste|नमस्ते|नमस्कार|हेलो|हाय)[.!?\s🙏😊]*$/i.test(prompt)) return send(res,200,{reply:'नमस्ते! 😊 बताइए, मैं आपकी क्या मदद करूँ?',sources:[],notice:''},{'X-AI-Provider':'instant','X-AI-Model':'greeting-fast-path'});
  const parts=[{text:prompt}];
  for (const file of attachments.slice(0,3)) {
    if (file?.type==='image' && typeof file.data==='string' && file.data.length<=8000000 && ['image/jpeg','image/png','image/webp'].includes(file.mimeType)) parts.push({inlineData:{mimeType:file.mimeType,data:file.data}});
    else if (file?.type==='pdf_text' && typeof file.text==='string') parts.push({text:'\nPDF '+clean(file.name,100)+':\n'+clean(file.text,50000)});
  }
  try {
    const result=await gemini(history.concat([{role:'user',parts}]),key);
    const reply=safeReply((result.data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join(''));
    if (!reply) return send(res,502,{error:'AI से खाली जवाब मिला। दोबारा कोशिश करें।'});
    return send(res,200,{reply,sources:[],notice:body.webSearch?'इस Node server में web search अभी configure नहीं है।':''},{'X-AI-Provider':'gemini','X-AI-Model':result.model});
  } catch(e) { return send(res,e.status||502,{error:e.message||'AI सेवा से संपर्क नहीं हो पाया।'}); }
}
function serveStatic(req,res,pathname) {
  let decoded;
  try { decoded=decodeURIComponent(pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
  const relative=decoded==='/'?'index.html':decoded.replace(/^\/+/, '');
  const file=path.resolve(ROOT,relative);
  if (!file.startsWith(ROOT+path.sep) || !PUBLIC_FILES.has(relative)) { res.writeHead(404); return res.end('Not found'); }
  fs.stat(file,(err,stat)=>{
    if (err || !stat.isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':path.basename(file)==='service-worker.js'?'no-cache':'public, max-age=300'});
    fs.createReadStream(file).pipe(res);
  });
}
function createServer() {
  const server=http.createServer(async (req,res)=>{
    const url=new URL(req.url,'http://localhost');
    const ok=cors(req,res);
    if (req.method==='OPTIONS') { if (!ok) return send(res,403,{error:'यह ऐप पता स्वीकार नहीं है।'}); res.writeHead(204); return res.end(); }
    if (url.pathname==='/health' || url.pathname==='/api/models' || url.pathname==='/api/image' || (url.pathname==='/' && req.method==='POST')) {
      if (!ok) return send(res,403,{error:'केवल अनुमति प्राप्त ऐप से आए अनुरोध स्वीकार हैं।'});
      return api(req,res,url.pathname);
    }
    if (req.method==='GET' || req.method==='HEAD') return serveStatic(req,res,url.pathname);
    return send(res,405,{error:'यह method उपलब्ध नहीं है।'});
  });
  server.requestTimeout=30000;
  server.headersTimeout=10000;
  server.keepAliveTimeout=5000;
  return server;
}
if (require.main===module) {
  const port=Number(process.env.PORT)||3000;
  createServer().listen(port,'0.0.0.0',()=>process.stdout.write('Nohar AI Node server listening on '+port+'\n'));
}
module.exports={createServer,safeReply,historyItems};
