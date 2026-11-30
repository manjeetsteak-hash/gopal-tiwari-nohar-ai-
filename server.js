'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3000);
const ROOT = path.join(__dirname, 'www');
const MODELS = ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUEST_BYTES = 10 * 1024 * 1024;
const MAX_PROMPT_CHARS = 8000;
const rate = new Map();

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Native Android WebView requests may omit Origin.
  const allowed = new Set([
    process.env.APP_ORIGIN,
    process.env.RENDER_EXTERNAL_URL,
    'capacitor://localhost',
    'http://localhost',
    'https://localhost'
  ].filter(Boolean).map(x => x.replace(/\/$/, '')));
  const requestOrigin = 'https://' + (req.headers.host || '');
  return allowed.has(origin.replace(/\/$/, '')) || origin === requestOrigin ||
    (req.headers['x-forwarded-proto'] === 'http' && origin === 'http://' + req.headers.host);
}
function headers(req) {
  const h = { 'Vary': 'Origin', 'X-Content-Type-Options': 'nosniff' };
  if (req.headers.origin && originAllowed(req)) {
    h['Access-Control-Allow-Origin'] = req.headers.origin;
    h['Access-Control-Allow-Methods'] = 'GET,POST,OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}
function send(res, req, status, data) {
  res.writeHead(status, { ...headers(req), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
function limited(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',').pop().trim();
  const now = Date.now();
  let x = rate.get(ip);
  if (!x || now - x.start >= WINDOW_MS) x = { start: now, count: 0 };
  x.count++;
  rate.set(ip, x);
  if (rate.size > 5000) for (const [k, v] of rate) if (now - v.start >= WINDOW_MS) rate.delete(k);
  return x.count > 30;
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0, chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > MAX_REQUEST_BYTES) { reject(Object.assign(new Error('अनुरोध बहुत बड़ा है।'), { status: 413 })); req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('अनुरोध पढ़ा नहीं जा सका।'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function cleanText(value, max) {
  return String(value || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, max);
}
function safeReply(value) {
  return cleanText(value, 24000)
    .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim();
}
function mime(file) {
  return ({ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon' })[path.extname(file).toLowerCase()] || 'application/octet-stream';
}
async function chat(req, res) {
  if (!req.headers.origin || !originAllowed(req)) return send(res, req, 403, { error: 'केवल आधिकारिक ऐप से आए अनुरोध स्वीकार हैं।' });
  if (limited(req)) return send(res, req, 429, { error: 'बहुत जल्दी-जल्दी सवाल भेजे गए। 15 मिनट बाद फिर कोशिश करें।' });
  if (!process.env.GEMINI_API_KEY) return send(res, req, 503, { error: 'सर्वर पर Gemini API key सेट नहीं है।' });
  let body;
  try { body = await readBody(req); } catch (e) { return send(res, req, e.status || 400, { error: e.message || 'अनुरोध गलत है।' }); }
  const prompt = cleanText(body.prompt, MAX_PROMPT_CHARS).trim();
  if (!prompt) return send(res, req, 400, { error: 'कृपया पहले अपना सवाल लिखें।' });
  if (String(body.prompt || '').length > MAX_PROMPT_CHARS) return send(res, req, 413, { error: 'सवाल बहुत लंबा है। कृपया 8,000 अक्षरों से छोटा सवाल भेजें।' });

  const history = (Array.isArray(body.history) ? body.history : []).slice(-10).map(m => ({
    role: m && m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: cleanText(m && m.content, 4000) }]
  })).filter(m => m.parts[0].text);
  const parts = [{ text: prompt }];
  for (const file of (Array.isArray(body.attachments) ? body.attachments : []).slice(0, 3)) {
    if (file && file.type === 'image' && typeof file.data === 'string' &&
      file.data.length <= 8_000_000 && ['image/jpeg','image/png','image/webp'].includes(file.mimeType)) {
      parts.push({ inlineData: { mimeType: file.mimeType, data: file.data } });
    } else if (file && file.type === 'pdf_text' && typeof file.text === 'string') {
      parts.push({ text: '\nPDF ' + cleanText(file.name, 100) + ':\n' + cleanText(file.text, 50000) });
    }
  }
  const contents = history.concat([{ role: 'user', parts }]);
  let lastStatus = 503;
  for (const model of MODELS) {
    let upstream, data;
    try {
      upstream = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(process.env.GEMINI_API_KEY), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: 'You are Gopal Tiwari Nohar AI. Reply in natural Hindi, English or Hinglish matching the user. Be accurate and clear. Never invent live prices. Finance and Forex content is educational, not financial advice. Never ask for passwords, OTPs or bank details.' }] },
          contents, generationConfig: { temperature: 0.5, maxOutputTokens: 1200 }
        })
      });
      data = await upstream.json().catch(() => ({}));
    } catch {
      lastStatus = 502;
      continue;
    }
    if (upstream.ok) {
      const reply = safeReply((data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''));
      if (!reply) return send(res, req, 502, { error: 'AI से खाली जवाब मिला। दोबारा कोशिश करें।' });
      return send(res, req, 200, { reply, sources: [], notice: '' });
    }
    lastStatus = upstream.status === 429 ? 429 : 502;
    if (![429,500,502,503,504].includes(upstream.status)) break;
  }
  const msg = lastStatus === 429 ? 'AI सेवा की सीमा पूरी हो गई है। थोड़ी देर बाद कोशिश करें।' :
    'AI सेवा अभी जवाब नहीं दे रही। इंटरनेट या सर्वर की key जाँचें और फिर कोशिश करें।';
  return send(res, req, lastStatus, { error: msg });
}
function staticFile(req, res, pathname) {
  let rel = decodeURIComponent(pathname || '/');
  if (rel === '/') rel = '/index.html';
  const file = path.resolve(ROOT, '.' + rel);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, 'index.html')) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type':'text/plain; charset=utf-8' }); return res.end('Not found'); }
    res.writeHead(200, { ...headers(req), 'Content-Type': mime(file), 'Cache-Control': file.endsWith('service-worker.js') ? 'no-cache' : 'public, max-age=300' });
    res.end(data);
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  if (req.method === 'OPTIONS') {
    if (!originAllowed(req)) return send(res, req, 403, { error: 'Origin not allowed' });
    res.writeHead(204, headers(req)); return res.end();
  }
  if (url.pathname === '/health' && req.method === 'GET') return send(res, req, 200, { ok: true, version: '2.0.0', providers: { gemini: Boolean(process.env.GEMINI_API_KEY) } });
  if ((url.pathname === '/api/chat' || url.pathname === '/') && req.method === 'POST') return chat(req, res);
  if (req.method === 'GET' || req.method === 'HEAD') return staticFile(req, res, url.pathname);
  return send(res, req, 404, { error: 'यह रास्ता उपलब्ध नहीं है।' });
});
server.listen(PORT, '0.0.0.0', () => console.log('Gopal Tiwari Nohar AI server listening on ' + PORT));
