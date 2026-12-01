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
    status, headers: { ...cors, ...extra, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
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
function xmlTag(item,tag){const m=new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+tag+'>','i').exec(item);return m?decodeXml(m[1]):''}
async function googleNews(query,hl='hi',gl='IN',ceid='IN:hi',limit=12){
 const url='https://news.google.com/rss/search?q='+encodeURIComponent(query)+'&hl='+hl+'&gl='+gl+'&ceid='+encodeURIComponent(ceid);
 const r=await fetch(url,{headers:{'Accept':'application/rss+xml, application/xml, text/xml'},signal:AbortSignal.timeout(9000),cf:{cacheTtl:300,cacheEverything:true}});
 if(!r.ok)throw new Error('news feed unavailable');
 const xml=await r.text(),items=[];const re=/<item>([\s\S]*?)<\/item>/gi;let m;
 while((m=re.exec(xml))&&items.length<limit){const item=m[1],title=xmlTag(item,'title'),link=xmlTag(item,'link'),description=xmlTag(item,'description'),published=xmlTag(item,'pubDate');const source=/<source[^>]*>([\s\S]*?)<\/source>/i.exec(item);if(!title||!/^https?:\/\//i.test(link))continue;items.push({title,description:description.slice(0,500),url:link,source:source?decodeXml(source[1]):'Google News',published})}
 return items
}
const NEWS_TOPICS={india:'India latest news Hindi',business:'India business economy latest news',markets:'India stock market NSE BSE latest news',world:'world latest news Hindi',technology:'technology AI latest news',forex:'India stock market NSE Nifty Sensex today rise fall; Indian rupee USD INR forex market today; global forex currencies dollar euro yen gold market news',events:'India today RBI meeting speech press conference economic calendar central bank policy; US Federal Reserve today meeting speech economic data; global central bank speeches meetings',rajasthan:'Rajasthan Jaipur latest news today economy business markets'};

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
    if (url.pathname === "/api/news" && request.method === "GET") {
      if (!originAllowed(request, env)) return json({ error: "केवल आधिकारिक ऐप से अनुरोध स्वीकार हैं।" }, 403, cors);
      if (rateLimited(request, "news", 60)) return json({ error: "समाचार अनुरोध की सीमा पूरी हो गई। थोड़ी देर बाद कोशिश करें।" }, 429, cors);
      const category=String(url.searchParams.get("category")||"india");
      const query=NEWS_TOPICS[category]||NEWS_TOPICS.india;
      try{return json({category,updatedAt:new Date().toISOString(),items:await googleNews(query,"hi","IN","IN:hi",15)},200,cors,{"Cache-Control":"public, max-age=300, stale-while-revalidate=600"});}
      catch{return json({error:"समाचार स्रोत अभी उपलब्ध नहीं है।"},502,cors);}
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
      return json({
        models,
        unavailable: [
          { id: "groq", label: "Groq", reason: "GROQ_API_KEY और provider adapter अभी configure नहीं हैं।" },
          { id: "mistral", label: "Mistral", reason: "MISTRAL_API_KEY और provider adapter अभी configure नहीं हैं।" },
          { id: "cerebras", label: "Cerebras", reason: "CEREBRAS_API_KEY और provider adapter अभी configure नहीं हैं।" },
          { id: "openrouter", label: "OpenRouter", reason: "OPENROUTER_API_KEY और provider adapter अभी configure नहीं हैं।" },
          { id: "combined", label: "3-AI Combined", reason: "तीन अलग AI providers अभी उपलब्ध नहीं हैं।" }
        ]
      }, 200, cors);
    }
    if (url.pathname === "/api/image" && request.method === "POST") {
      if (!originAllowed(request, env)) return json({ error: "केवल आधिकारिक ऐप से आए अनुरोध स्वीकार हैं।" }, 403, cors);
      if (rateLimited(request, "image", 8)) return json({ error: "तस्वीर बनाने की सीमा पूरी हो गई। थोड़ी देर बाद कोशिश करें।" }, 429, cors);
      if (!env.GEMINI_API_KEY) return json({ error: "Cloudflare पर Gemini API key सेट नहीं है।" }, 503, cors);
      let body;
      try { body = await readBody(request); } catch (e) { return json({ error: e.message || "अनुरोध गलत है।" }, e.status || 400, cors); }
      const prompt = cleanText(body?.prompt, 3000).trim();
      if (!prompt) return json({ error: "तस्वीर का विवरण लिखें।" }, 400, cors);
      try {
        const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image:generateContent", {
          method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY }, signal: AbortSignal.timeout(90000),
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Generate one high-quality image for this request. Return an image, not only a description. Prompt: " + prompt }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "1:1", imageSize: "1K" } } })
        });
        const data = await upstream.json().catch(() => ({}));
        if (!upstream.ok) return json({ error: cleanText(data?.error?.message || "Image generation सेवा अभी उपलब्ध नहीं है।", 400) }, upstream.status === 429 ? 429 : 502, cors);
        const parts = data.candidates?.[0]?.content?.parts || [];
        const img = parts.find(p => p.inlineData?.data && /^image\/(png|jpeg|webp)$/.test(p.inlineData.mimeType || ""));
        if (!img) return json({ error: "AI ने इस बार तस्वीर नहीं लौटाई। अलग विवरण देकर दोबारा कोशिश करें।" }, 502, cors);
        return json({ image: img.inlineData.data, mimeType: img.inlineData.mimeType, text: cleanText(parts.filter(p => p.text).map(p => p.text).join("\n"), 1000) }, 200, cors);
      } catch (e) { return json({ error: e.name === "TimeoutError" ? "तस्वीर बनाने में समय लग गया। दोबारा कोशिश करें।" : "Image generation सेवा से संपर्क नहीं हो पाया।" }, 502, cors); }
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
