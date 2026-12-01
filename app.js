// External fonts omitted for faster first render; system font fallbacks are used.
(()=>{'use strict';
const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}};
const API_ORIGIN='https://nohar-ai-api.manjeetsteak.workers.dev';
const wurl=()=>location.protocol==='capacitor:'?API_ORIGIN:location.origin;
let hist=[];try{hist=JSON.parse(store.get('gtn15_chat','[]'))}catch{}
const saveHist=()=>{if(!store.set('gtn15_chat',JSON.stringify(hist.slice(-40)))){const f=document.getElementById('fstat');if(f)f.textContent='⚠ फोन का स्टोरेज/ब्राउज़र स्टोरेज भर गया; पुरानी चैट हटाइए।'}};

function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));if(id==='cfg'){$('theme').value=store.get('gtn15_theme','auto');$('fsize').value=store.get('gtn15_fs','m');$('mlang').value=mlang();$('customInstructions').value=store.get('gtn15_custom_instructions','')}if(id==='news')loadNews();if(id==='marketNews'){loadMarketNews();startMarketNewsAutoRefresh()}else stopMarketNewsAutoRefresh();if(id==='offline')offline();if(id==='chats')rChats();if(MK[id]){mkLoad(id);startMarketQuoteRefresh(id)}else stopMarketQuoteRefresh();if(id==='academy')initAcad();if(id==='chartAcademy')initChartAcademy();if(id==='library'){rShelf();if(!$('lres').children.length)libGo(0)}if(id==='tools')initTools();}
let depth=0,curScreen=store.get('gtn15_screen','home');
function go(id,pop){if(!pop&&id!==curScreen){try{history.pushState({s:id},'');depth++}catch{}}curScreen=id;store.set('gtn15_screen',id);show(id);const sc=$(id);if(sc){const l=sc.querySelector('#log,.panel,.mk');if(l&&id!=='chat')l.scrollTop=0}}
function back(){if(depth>0)history.back();else go('home',true)}
try{history.replaceState({s:'home'},'')}catch{}
addEventListener('popstate',e=>{const sid=(e.state&&e.state.s)||'home';if(depth>0)depth--;go($(sid)&&$(sid).classList.contains('screen')?sid:'home',true)});
document.addEventListener('click',e=>{const dailyBtn=e.target.closest('#dailyLearn');if(dailyBtn){const d=dailyData[(new Date().getDate()+new Date().getMonth()*31)%dailyData.length];setQ(d.prompt);go('chat');return}const cont=e.target.closest('#continueLearn');if(cont){acadType=store.get('gtn15_acad_type','share');cur=Number(store.get(acadType==='share'?'gtn15_share_cur':'gtn15_fx_cur','0'))||0;go('academy');return}const t=e.target.closest('[data-go]');if(!t)return;if(t.dataset.newsCategory){marketNewsCategory=t.dataset.newsCategory;store.set('gtn15_market_news_category',marketNewsCategory);marketNewsItems=[]}if(t.dataset.go==='home'&&t.closest('.bar'))back();else{if(t.dataset.go==='academy'){acadType=t.dataset.course==='share'?'share':'forex';store.set('gtn15_acad_type',acadType);cur=Number(store.get(acadType==='share'?'gtn15_share_cur':'gtn15_fx_cur','0'))||0;$('academyTitle').textContent=acadType==='forex'?'Forex सीखें':'भारतीय शेयर बाज़ार सीखें'}go(t.dataset.go)}});



const MK={
 india:{tz:'Asia/Kolkata',iv:'D',list:[
  ['NSE:NIFTY','Nifty 50'],['NSE:BANKNIFTY','Bank Nifty'],['BSE:SENSEX','Sensex'],
  ['NSE:RELIANCE','Reliance Industries'],['NSE:TCS','Tata Consultancy Services'],
  ['NSE:HDFCBANK','HDFC Bank'],['NSE:ICICIBANK','ICICI Bank'],['NSE:INFY','Infosys'],
  ['NSE:SBIN','State Bank of India'],['NSE:BHARTIARTL','Bharti Airtel'],['NSE:ITC','ITC Limited'],
  ['NSE:LT','Larsen & Toubro'],['NSE:AXISBANK','Axis Bank'],['NSE:KOTAKBANK','Kotak Mahindra Bank'],
  ['NSE:WIPRO','Wipro'],['NSE:TATAMOTORS','Tata Motors'],['NSE:SUNPHARMA','Sun Pharma'],
  ['NSE:MARUTI','Maruti Suzuki'],['NSE:BAJFINANCE','Bajaj Finance'],
  ['NSE:ASIANPAINT','Asian Paints'],['NSE:HINDUNILVR','Hindustan Unilever']
 ]},
 forex:{tz:'Etc/UTC',iv:'60',list:[['FX:EURUSD','EUR/USD'],['FX:GBPUSD','GBP/USD'],['FX:USDJPY','USD/JPY'],['FX_IDC:USDINR','USD/INR'],['OANDA:XAUUSD','Gold'],['OANDA:XAGUSD','Silver'],['FX:AUDUSD','AUD/USD']]}
};
const mkSym={india:MK.india.list[0][0],forex:MK.forex.list[0][0]};
const dark=()=>{const t=store.get('gtn15_theme','auto');return t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches)};
const FS={s:'14px',m:'16px',l:'18px',xl:'20px'};
function applyPrefs(){const r=document.documentElement,t=store.get('gtn15_theme','auto');if(t==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);r.style.setProperty('--fs',FS[store.get('gtn15_fs','m')]||'16px');const m=document.querySelector('meta[name=theme-color]');if(m)m.content=dark()?'#1d1715':'#f7f2ee'}
applyPrefs();
const mlang=()=>store.get('gtn15_mlang','hi-IN');
$('saveInstructions').onclick=()=>{store.set('gtn15_custom_instructions',$('customInstructions').value.trim().slice(0,1500));$('st').textContent='आपकी पसंद इसी फोन में सेव हो गई।'};
const updateWebSearch=()=>{const on=store.get('gtn15_websearch','0')==='1';$('webSearch').classList.toggle('on',on);$('webSearch').textContent=on?'🌐 लाइव खबर संदर्भ चालू':'🌐 लाइव खबर संदर्भ बंद';$('webSearchHint').textContent=on?'चालू: सवाल भेजने पर Google News से ताज़ा खबरों के अंश जोड़े जाएँगे। यह लाइव भाव या guaranteed real-time डेटा नहीं है।':'बंद: सामान्य AI जवाब। आज की खबर, सरकारी घोषणा या हालिया घटना पूछते समय चालू करें।'};$('webSearch').onclick=()=>{store.set('gtn15_websearch',store.get('gtn15_websearch','0')==='1'?'0':'1');updateWebSearch()};
updateWebSearch();
const grow=()=>{const q=$('q');q.style.height='auto';q.style.height=Math.min(q.scrollHeight,120)+'px'};
const setQ=v=>{$('q').value=v;grow()};
function tv(host,file,cfg){
  host.textContent='';
  const w=document.createElement('div');w.className='tradingview-widget-container';w.style.cssText='height:100%;width:100%';
  const i=document.createElement('div');i.className='tradingview-widget-container__widget';i.style.cssText='height:100%;width:100%';w.appendChild(i);
  const s=document.createElement('script');s.async=true;s.src='https://s3.tradingview.com/external-embedding/'+file;s.text=JSON.stringify(cfg);
  s.onerror=()=>{host.textContent='';const note=document.createElement('p');note.className='note';note.textContent='TradingView से यह चार्ट/सिंबल अभी लोड नहीं हुआ। इंटरनेट, उपलब्ध symbol और provider feed जाँचें। मुफ़्त फ़ीड में देरी संभव है।';const retry=document.createElement('button');retry.className='chip';retry.textContent='↻ चार्ट दोबारा लोड करें';retry.onclick=()=>tv(host,file,cfg);host.append(note,retry);if(cfg.symbol){const link=document.createElement('a');link.className='chip';link.textContent='TradingView पर खोलें';link.href='https://www.tradingview.com/chart/?symbol='+encodeURIComponent(cfg.symbol);link.target='_blank';link.rel='noopener noreferrer';host.appendChild(link)}};
  w.appendChild(s);host.appendChild(w);
}
function mkChart(k){
  tv($(k+'-chart'),'embed-widget-advanced-chart.js',{autosize:true,symbol:mkSym[k],interval:MK[k].iv,timezone:MK[k].tz,theme:dark()?'dark':'light',style:'1',locale:'en',allow_symbol_change:true,hide_side_toolbar:true,calendar:false,support_host:'https://www.tradingview.com'});
}
let marketQuoteTimer=null;
function stopMarketQuoteRefresh(){if(marketQuoteTimer){clearInterval(marketQuoteTimer);marketQuoteTimer=null}}
function startMarketQuoteRefresh(k){stopMarketQuoteRefresh();const refresh=()=>{if(document.visibilityState==="visible"&&document.querySelector(".screen.on")?.id===k)loadMarketQuotes(k)};refresh();marketQuoteTimer=setInterval(refresh,60000)}
async function loadMarketQuotes(k){
 const host=$(k+"-tape");if(!host)return;
 try{
  const response=await fetch(wurl()+"/api/quotes?market="+encodeURIComponent(k),{headers:{"Accept":"application/json"}}),data=await response.json();
  if(!response.ok||!Array.isArray(data.items)||!data.items.length)throw new Error(data.error||"भाव उपलब्ध नहीं हैं");
  host.textContent="";const row=document.createElement("div");row.className="quote-row";
  for(const item of data.items){const card=document.createElement("div");card.className="quote-card";const name=document.createElement("b");name.className="quote-name";name.textContent=item.name;const price=document.createElement("strong");price.className="quote-price";const digits=item.currency==="INR"?2:4;price.textContent=Number(item.price).toLocaleString("en-IN",{minimumFractionDigits:digits,maximumFractionDigits:digits})+" "+String(item.currency||"");const change=document.createElement("span");change.className="quote-change";if(Number.isFinite(item.changePercent)){const sign=item.changePercent>0?"+":"";change.textContent=sign+Number(item.change).toFixed(2)+" ("+sign+item.changePercent.toFixed(2)+"%)";change.classList.add(item.changePercent>0?"up":item.changePercent<0?"down":"flat")}else change.textContent="बदलाव उपलब्ध नहीं";card.append(name,price,change);row.appendChild(card)}
  const note=document.createElement("div");note.className="quote-source";const times=data.items.map(x=>x.timestamp).filter(Boolean).sort(),latest=times.length?new Date(times[times.length-1]).toLocaleString("hi-IN",{timeZone:"Asia/Kolkata"}):"समय उपलब्ध नहीं";note.textContent="स्रोत: Yahoo Finance · अंतिम डेटा समय: "+latest+" · मुफ्त/अनौपचारिक, विलंबित या संकेतात्मक भाव · "+(data.unavailable?data.unavailable+" सिंबल उपलब्ध नहीं":"");host.append(row,note);
 }catch(error){host.textContent="";const msg=document.createElement("span");msg.className="note";msg.textContent="भाव अभी नहीं मिल पाए: "+String(error.message||error);const retry=document.createElement("button");retry.className="chip";retry.type="button";retry.textContent="↻ भाव फिर लाएँ";retry.onclick=()=>loadMarketQuotes(k);host.append(msg,retry)}
}
function mkLoad(k){
  const c=$(k+'-chips');
  const renderChoices=(query='')=>{
    c.textContent='';
    const q=String(query).trim().toLowerCase();
    const rows=MK[k].list.filter(([sym,name])=>!q||(sym+' '+name).toLowerCase().includes(q));
    if(k==='india'){
      const info=$('india-stock-count');
      if(info)info.textContent='मिले: '+rows.length+' / '+MK[k].list.length+' चुने हुए शेयर/इंडेक्स';
    }
    rows.forEach(([sym,name])=>{
      const b=document.createElement('button');b.className='chip'+(sym===mkSym[k]?' on':'');b.type='button';b.textContent=name;
      b.onclick=()=>{mkSym[k]=sym;c.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));mkChart(k)};
      c.appendChild(b);
    });
    if(!rows.length){const empty=document.createElement('span');empty.className='note';empty.textContent='कोई मेल नहीं मिला। दूसरा नाम या सिंबल खोजें।';c.appendChild(empty)}
  };
  renderChoices(k==='india'?($('india-stock-search')?.value||''):'');
  if(k==='india'&&!$('india-stock-search').dataset.bound){
    $('india-stock-search').addEventListener('input',e=>renderChoices(e.target.value));
    $('india-stock-search').dataset.bound='1';
  }
  mkChart(k);
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{const on=document.querySelector('.screen.on');if(on&&MK[on.id])mkChart(on.id)});document.addEventListener('visibilitychange',()=>{const on=document.querySelector('.screen.on');if(document.visibilityState==='visible'&&on&&MK[on.id])loadMarketQuotes(on.id)});

const log=$('log');
function bubble(cls,txt){const d=document.createElement('div');d.className='m '+cls;d.textContent=txt;log.appendChild(d);log.scrollTop=log.scrollHeight;return d}

function mdInline(par,text){
  const re=/(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))|((?<![\w*])\*(?!\s)[^*\n]+?(?<!\s)\*(?![\w*]))/g;let i=0,m;
  while((m=re.exec(text))){if(m.index>i)par.appendChild(document.createTextNode(text.slice(i,m.index)));const t=m[0];let e;
    if(m[1]){e=document.createElement('code');e.textContent=t.slice(1,-1)}
    else if(m[2]){e=document.createElement('strong');e.textContent=t.slice(2,-2)}
    else if(m[3]){const k=t.indexOf('](');e=document.createElement('a');e.textContent=t.slice(1,k);e.href=t.slice(k+2,-1);e.target='_blank';e.rel='noopener noreferrer'}
    else{e=document.createElement('em');e.textContent=t.slice(1,-1)}
    par.appendChild(e);i=m.index+t.length}
  if(i<text.length)par.appendChild(document.createTextNode(text.slice(i)))}
function mdInto(el,src){
  el.textContent='';el.classList.add('md');const L=String(src).replace(/\r/g,'').split('\n');let i=0,para=null,list=null;
  const end=()=>{para=null;list=null};
  while(i<L.length){const ln=L[i];let m;
    if(/^\s*```/.test(ln)){end();const buf=[];i++;while(i<L.length&&!/^\s*```/.test(L[i])){buf.push(L[i]);i++}i++;const pre=document.createElement('pre'),c=document.createElement('code');c.textContent=buf.join('\n');pre.appendChild(c);el.appendChild(pre);continue}
    if(/^\s*\|/.test(ln)){end();const buf=[];while(i<L.length&&/^\s*\|/.test(L[i])){buf.push(L[i]);i++}const pre=document.createElement('pre');pre.textContent=buf.join('\n');el.appendChild(pre);continue}
    if((m=/^(#{1,6})\s+(.*)$/.exec(ln))){end();const h=document.createElement(m[1].length<=2?'h3':m[1].length===3?'h4':'h5');mdInline(h,m[2]);el.appendChild(h);i++;continue}
    if((m=/^\s*([-*•])\s+(.*)$/.exec(ln))||(m=/^\s*(\d+)[.)]\s+(.*)$/.exec(ln))){const ord=/\d/.test(m[1]);if(!list||list.tagName!==(ord?'OL':'UL')){para=null;list=document.createElement(ord?'ol':'ul');el.appendChild(list)}const li=document.createElement('li');mdInline(li,m[2]);list.appendChild(li);i++;continue}
    if(!ln.trim()){end();i++;continue}
    list=null;if(!para){para=document.createElement('p');el.appendChild(para)}else para.appendChild(document.createElement('br'));mdInline(para,ln);i++}
  if(!el.firstChild)el.textContent=String(src)}
function bubbleMd(txt){const d=bubble('a','');mdInto(d,txt);return d}
const GREET='नमस्ते! मैं Gopal Tiwari Nohar AI हूँ। हिंदी, English या Hinglish में पूछिए।';
const sessions=()=>{try{const a=JSON.parse(store.get('gtn15_chats','[]'));return Array.isArray(a)?a.filter(x=>x&&Array.isArray(x.m)):[]}catch{return[]}};
const saveSessions=a=>store.set('gtn15_chats',JSON.stringify(a.slice(0,30)));
const titleOf=h=>{const u=h.find(m=>m.role==='user');return u?u.content.replace(/\s+/g,' ').trim().slice(0,48):'खाली चैट'};
function archiveCurrent(){if(!hist.length)return;const a=sessions();a.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:titleOf(hist),ts:Date.now(),m:hist.slice(-40)});saveSessions(a)}
function bubbleUser(txt,index){const d=bubble('u',''),span=document.createElement('span'),edit=document.createElement('button');span.textContent=txt;edit.className='user-edit';edit.textContent='✎ Edit';edit.onclick=()=>{if(ctl){$('fstat').textContent='पहले चल रहा जवाब रोकें।';return}setQ(txt);hist=hist.slice(0,index);saveHist();renderLog();$('q').focus();$('fstat').textContent='सवाल संपादित करें और फिर भेजें।'};d.append(span,edit);return d}
const starters=[['📈 सीखें','Nifty चार्ट कैसे समझें? शुरुआती स्तर से सरल हिंदी में समझाओ।'],['✉️ लिखें','एक सरल और विनम्र ईमेल लिखो: [अपना विषय लिखें]'],['🧠 समझें','इस विषय को आसान हिंदी में उदाहरण सहित समझाओ: [विषय]'],['🔎 विश्लेषण','इस जानकारी का फायदे, नुकसान और जोखिम सहित विश्लेषण करो: [विवरण]'],['📰 ताज़ा खबरें','भारत की आज की प्रमुख आर्थिक और बाजार खबरें बताओ।']];
function renderStarters(){const wrap=document.createElement('div');wrap.className='starter-wrap';const title=document.createElement('p');title.className='note';title.textContent='तुरंत आज़माएँ';wrap.appendChild(title);starters.forEach(([label,prompt])=>{const b=document.createElement('button');b.className='chip';b.textContent=label;b.onclick=()=>{setQ(prompt);$('q').focus()};wrap.appendChild(b)});log.appendChild(wrap)}
function renderLog(){log.textContent='';if(!hist.length){bubble('a',GREET);renderStarters()}else hist.forEach((m,i)=>m.role==='user'?bubbleUser(m.content,i):bubbleMd(m.content))}
function busy(){if(ctl){$('fstat').textContent='पहले चल रहा जवाब रोकें (⏹)।';return true}return false}
function newChat(){if(busy())return;archiveCurrent();hist=[];saveHist();atts=[];$('fstat').textContent='';renderLog()}
function openSession(id){if(busy())return;const a=sessions(),s=a.find(x=>x.id===id);if(!s)return;saveSessions(a.filter(x=>x.id!==id));archiveCurrent();hist=s.m.slice(-40);saveHist();renderLog();go('chat')}
let deletedSession=null;
function rChats(){const l=$('clist'),q=$('cfind').value.trim().toLowerCase(),all=sessions(),a=all.filter(x=>!q||(x.t+' '+x.m.map(m=>m.content).join(' ')).toLowerCase().includes(q));l.textContent='';const savedBox=$('starredReplies');savedBox.textContent='';let starred=[];try{starred=JSON.parse(store.get('gtn15_starred_replies','[]'))}catch{}starred.forEach((x,i)=>{const row=document.createElement('div');row.className='bk';const p=document.createElement('p');p.textContent=String(x.text||'').slice(0,260);const cp=document.createElement('button');cp.className='chip';cp.textContent='📋 कॉपी';cp.onclick=async()=>{cp.textContent=(await copyText(x.text))?'✓ कॉपी हुआ':'कॉपी नहीं हुआ'};const rm=document.createElement('button');rm.className='chip';rm.textContent='हटाएँ';rm.onclick=()=>{starred.splice(i,1);store.set('gtn15_starred_replies',JSON.stringify(starred));rChats()};row.append(p,cp,rm);savedBox.appendChild(row)});if(!starred.length)savedBox.textContent='अभी कोई जवाब Star नहीं किया। चैट के जवाब के नीचे ☆ Star दबाएँ।';
  $('cdelall').hidden=!all.length;$('cnote').textContent=a.length?'पिन की हुई चैट सबसे ऊपर। नाम बदलने और हटाने के विकल्प भी हैं।':(q?'कोई चैट नहीं मिली।':'अभी कोई पुरानी चैट नहीं। "＋" दबाने पर मौजूदा चैट यहाँ आ जाती है।');
  const folderFilter=$('chatFolderFilter')?.value||'all';
  a.filter(x=>folderFilter==='all'||(folderFilter==='none'?!x.folder:x.folder===folderFilter)).sort((x,y)=>Number(!!y.pinned)-Number(!!x.pinned)||y.ts-x.ts).forEach(x=>{const row=document.createElement('div');row.className='bk';row.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap';const b=document.createElement('button');b.className='link';b.style.cssText='flex:1;min-width:100px;text-align:left;text-decoration:none;color:var(--ink)';b.textContent=(x.pinned?'📌 ':'')+x.t;const d=document.createElement('span');d.className='note';d.textContent=new Date(x.ts).toLocaleDateString('hi-IN',{day:'numeric',month:'short'})+' · '+Math.ceil(x.m.length/2)+' सवाल';const folder=document.createElement('button');folder.className='link';folder.textContent='📁 '+(x.folder||'फ़ोल्डर');folder.setAttribute('aria-label','चैट फ़ोल्डर बदलें');folder.onclick=()=>{const choices=['सामान्य','सीखना','शेयर बाजार','Forex','काम'];const pick=prompt('फ़ोल्डर चुनें: '+choices.join(' / '),x.folder||'सामान्य');if(pick&&choices.includes(pick)){const z=sessions(),y=z.find(y=>y.id===x.id);if(y)y.folder=pick==='सामान्य'?'':pick;saveSessions(z);rChats()}};const pin=document.createElement('button');pin.className='link';pin.textContent=x.pinned?'Unpin':'📌';pin.setAttribute('aria-label','चैट पिन करें');pin.onclick=()=>{const z=sessions();const y=z.find(y=>y.id===x.id);if(y)y.pinned=!y.pinned;saveSessions(z);rChats()};const edit=document.createElement('button');edit.className='link';edit.textContent='✎';edit.setAttribute('aria-label','नाम बदलें');edit.onclick=()=>{const name=prompt('इस चैट का नया नाम लिखें',x.t);if(name&&name.trim()){const z=sessions(),y=z.find(y=>y.id===x.id);if(y)y.t=name.trim().slice(0,60);saveSessions(z);rChats()}};const del=document.createElement('button');del.className='link';del.textContent='✕';del.setAttribute('aria-label','चैट हटाएँ');b.onclick=()=>openSession(x.id);del.onclick=()=>{deletedSession=x;saveSessions(sessions().filter(y=>y.id!==x.id));rChats();$('cnote').textContent='चैट हटाई गई। वापस लाने के लिए नीचे Undo दबाएँ।';const undo=document.createElement('button');undo.className='chip';undo.textContent='↶ Undo';undo.onclick=()=>{if(deletedSession){saveSessions([deletedSession,...sessions()]);deletedSession=null;rChats()}};l.prepend(undo)};row.append(b,d,folder,pin,edit,del);l.appendChild(row)})}
$('cfind').oninput=rChats;$('chatFolderFilter').onchange=rChats;$('newchat').onclick=newChat;
$('cdelall').onclick=()=>{if(confirm('सभी पुरानी चैट हमेशा के लिए हटाएँ? (मौजूदा चैट नहीं हटेगी)')){deletedSession=null;saveSessions([]);rChats()}};

async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch{try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();return ok}catch{return false}}}
function addActs(out,text,answer){
  const d=document.createElement('div');d.className='acts';
  const c=document.createElement('button');c.className='chip cp';c.textContent='📋 कॉपी';c.onclick=async()=>{c.textContent=(await copyText(answer))?'✓ कॉपी हुआ':'कॉपी नहीं हुआ'};
  const r=document.createElement('button');r.className='chip rg';r.textContent='↻ दोबारा बनाएँ';r.onclick=()=>{if(ctl)return;const n=hist.length;if(n>=2&&hist[n-2].content===text&&hist[n-1].role==='assistant'){hist.splice(n-2,2);saveHist()}run(text,out,{acc:'',srcs:[]})};
  const follow=(label,prompt)=>{const b=document.createElement('button');b.className='chip';b.textContent=label;b.onclick=()=>{if(ctl)return;const q=prompt+'\n\nजवाब:\n'+answer;bubbleUser(q,hist.length);const next=bubble('a','…');run(q,next,{acc:'',srcs:[]})};d.appendChild(b)};
  follow('✂️ छोटा करें','इस जवाब को 3 से 5 छोटे बिंदुओं में संक्षेप करें। जरूरी तथ्य और चेतावनी न हटाएँ।');
  follow('✨ सरल हिंदी','इस जवाब को बहुत आसान हिंदी में, छोटे बिंदुओं और एक सरल उदाहरण के साथ समझाएँ।');
  const more=document.createElement('details');more.className='act-more';const summary=document.createElement('summary');summary.textContent='और';more.appendChild(summary);
  const sh=document.createElement('button');sh.className='chip sh';sh.textContent='↗ साझा करें';sh.onclick=async()=>{const x=await shareText(answer);sh.textContent=x==='copied'?'✓ कॉपी हुआ':x==='fail'?'शेयर नहीं हुआ':'↗ साझा करें'};
  const saved=()=>{try{return JSON.parse(store.get('gtn15_starred_replies','[]'))}catch{return[]}};const stars=saved();const star=document.createElement('button');star.className='chip';star.textContent=stars.some(x=>x.text===answer)?'★ सेव':'☆ सेव';star.onclick=()=>{let a=saved();if(a.some(x=>x.text===answer))a=a.filter(x=>x.text!==answer);else a.unshift({text:answer,ts:Date.now()});store.set('gtn15_starred_replies',JSON.stringify(a.slice(0,100)));star.textContent=a.some(x=>x.text===answer)?'★ सेव':'☆ सेव'};
  more.append(sh,star);d.append(c,r,more);out.appendChild(d)}
hist.forEach(m=>m.role==='user'?bubble('u',m.content):bubbleMd(m.content));


const paint=out=>{let raf=0,txt='';return{set(t){txt=t;if(!raf)raf=requestAnimationFrame(()=>{raf=0;out.textContent=txt;log.scrollTop=log.scrollHeight})},flush(){if(raf){cancelAnimationFrame(raf);raf=0}out.textContent=txt;log.scrollTop=log.scrollHeight}}};
async function readSSE(r,on){const rd=r.body.getReader(),dec=new TextDecoder();let buf='';for(;;){const {value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith('data:'))continue;const raw=line.slice(5).trim();if(!raw||raw==='[DONE]')continue;let d;try{d=JSON.parse(raw)}catch{continue}on(d)}}}
let ctl=null;
const setSend=on=>{const s=$('send');s.textContent=on?'⏹':'➤';s.setAttribute('aria-label',on?'रोकें':'भेजें')};
function addBtn(out,label,fn){const b=document.createElement('button');b.className='chip';b.textContent=label;b.style.marginTop='8px';b.onclick=()=>{b.disabled=true;fn()};out.appendChild(document.createElement('br'));out.appendChild(b)}
async function run(text,out,st,opts){
  const base=wurl(),pt=paint(out),t0=performance.now();opts=opts||{};
  if(!opts.append){st.acc='';st.srcs=[];st.notice='';st.t1=undefined}
  const _set=pt.set;pt.set=t=>{if(st.t1===undefined)st.t1=performance.now();_set(t)};
  out.className='m a';if(!st.acc)out.textContent='…';
  ctl=new AbortController();const sig=ctl.signal;setSend(true);
  try{
    {
      let effectivePrompt=text;const custom=store.get('gtn15_custom_instructions','').trim();if(custom)effectivePrompt='यूज़र की स्थायी पसंद/निर्देश: '+custom+'\n\nयूज़र का सवाल: '+text;
      if(store.get('gtn15_websearch','0')==='1'){try{const wr=await fetch(base+'/api/search?q='+encodeURIComponent(text.slice(0,180)),{signal:sig});if(wr.ok){const wd=await wr.json();if(wd.items&&wd.items.length){effectivePrompt+='\n\nताज़ा समाचार संदर्भ (स्रोत/समय सहित):\n'+wd.items.map((x,i)=>(i+1)+'. '+x.title+' | '+x.source+' | '+x.published+' | '+x.description+' | '+x.url).join('\n');st.srcs=[...(st.srcs||[]),...wd.items.map(x=>({title:x.title,url:x.url}))];st.notice='Google News RSS से ताज़ा समाचार संदर्भ जोड़े गए हैं।'}}}catch(e){if(e.name==='AbortError')throw e;st.notice='लाइव समाचार खोज अभी उपलब्ध नहीं; सामान्य AI जवाब जारी है।'}}
      const body={prompt:effectivePrompt,history:hist.slice(-12),mode:$('mode').value,attachments:atts,stream:false};
      if(opts.exclude&&opts.exclude.length)body.exclude=opts.exclude;if(opts.continueFrom)body.continueFrom=opts.continueFrom;
      const r=await fetch(base,{method:'POST',headers:hdr(),signal:sig,body:JSON.stringify(body)});
      const ct=r.headers.get('Content-Type')||'';st.provider=r.headers.get('X-AI-Provider')||st.provider;st.model=r.headers.get('X-AI-Model')||st.model;
      if(!r.ok){let m='';try{m=(await r.json()).error||''}catch{}throw Error(m||('सर्वर त्रुटि '+r.status))}
      if(ct.includes('event-stream')){await readSSE(r,d=>{if(d.error)throw Error(d.error);if(d.sources)st.srcs=d.sources;if(d.notice)st.notice=d.notice;if(d.text){st.acc+=d.text;pt.set(st.acc)}})}
      else{const d=await r.json();if(!r.ok)throw Error(d.error||'सर्वर से जवाब नहीं मिला');st.acc=d.reply||'';st.srcs=d.sources||[];if(d.notice)st.notice=d.notice;if(d.contributors)st.acc+='\n\nAI: '+d.contributors.join(', ')}
      if(!st.acc)throw Error('खाली जवाब मिला');pt.flush()}
    mdInto(out,st.acc);
    if(st.srcs.length){const s=document.createElement('div');s.className='src';st.srcs.forEach(x=>{if(!/^https?:\/\//.test(x.url))return;const a=document.createElement('a');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=x.title||x.url;s.appendChild(a);s.appendChild(document.createElement('br'))});out.appendChild(s)}
    {const f=document.createElement('div');f.className='src';f.dataset.timing='1';const tot=((performance.now()-t0)/1000).toFixed(1);f.textContent='⚡ '+(st.t1!==undefined?((st.t1-t0)/1000).toFixed(1)+'s पहला शब्द · ':'')+tot+'s कुल'+((st.model||st.provider)?' · '+(st.model||st.provider):'')+(st.notice?'\nℹ '+st.notice:'');out.appendChild(f)}
    addActs(out,text,st.acc);
    hist.push({role:'user',content:text},{role:'assistant',content:st.acc});saveHist();
    if(liveVoiceOn)speakText(st.acc,()=>{if(liveVoiceOn){liveRestart=true;startLiveRecognition()}});
  }catch(err){
    pt.flush();
    if(err.name==='AbortError'){if(st.acc){out.textContent=st.acc+'\n\n[रोका गया]';hist.push({role:'user',content:text},{role:'assistant',content:st.acc});saveHist()}else{out.className='m e';out.textContent='रोका गया।'}}
    else if(st.acc&&st.acc!==(opts.continueFrom||'')){const part=st.acc,prov=st.provider;out.className='m a';out.textContent=part+'\n\n⚠ जवाब बीच में रुक गया: '+err.message;
      addBtn(out,'↻ दूसरे AI से जारी रखें',()=>{out.textContent=part;run(text,out,st,{append:true,continueFrom:part,exclude:[...(opts.exclude||[]),...(prov?[prov]:[])]})})}
    else{out.className='m e';const em=/Failed to fetch|NetworkError|fetch failed/i.test(String(err.message))?'सर्वर से संपर्क नहीं हो पाया। इंटरनेट या सर्वर की स्थिति जाँचें।':/timeout|timed out/i.test(String(err.message))?'जवाब आने में समय लग गया। कृपया दोबारा कोशिश करें।':String(err.message).slice(0,180);out.textContent=(st.acc?st.acc+'\n\n':'')+'जवाब नहीं मिला। '+em;const o2=opts;addBtn(out,'↻ दोबारा कोशिश करें',()=>run(text,out,st,o2))}}
  finally{ctl=null;setSend(false);atts=[];$('fstat').textContent=''}
}
async function ask(){
  if(ctl){ctl.abort();return}
  const text=$('q').value.trim();if(!text)return;
  if(navigator.onLine===false){bubble('e','इंटरनेट बंद है। चालू करके दोबारा भेजें (आपका सवाल बॉक्स में रखा है)।');return}
  
  setQ('');bubbleUser(text,hist.length);const out=bubble('a','…');
  await run(text,out,{acc:'',srcs:[]})
}

let atts=[];

async function generateImage(){
  const rawImagePrompt=$('q').value.trim()||window.prompt('किस तरह की तस्वीर बनानी है?');
  if(!rawImagePrompt)return;
  const imageStyle=$('imageStyle')?.value||'natural',imageRatio=$('imageRatio')?.value||'square';
  const styleText={natural:'स्वाभाविक और साफ़ दृश्य',illustration:'रंगीन digital illustration',photo:'यथार्थवादी professional photography',watercolor:'watercolor painting','3d':'3D render'}[imageStyle]||'स्वाभाविक';
  const ratioText={square:'1:1 square composition',portrait:'4:5 portrait composition',landscape:'16:9 landscape composition'}[imageRatio]||'1:1 square composition';
  const imagePrompt=rawImagePrompt+'\nStyle: '+styleText+'. Aspect ratio/composition: '+ratioText+'. Keep the composition uncluttered.';
  if(!imagePrompt)return;
  $('fstat').textContent='तस्वीर बनाई जा रही है…';
  try{
    const r=await fetch(wurl()+'/api/image',{method:'POST',headers:hdr(),body:JSON.stringify({prompt:imagePrompt})});
    const d=await r.json();if(!r.ok)throw Error(d.error||'तस्वीर नहीं बन पाई');
    const box=document.createElement('div');box.className='m a';
    if(d.text){const p=document.createElement('p');p.textContent=d.text;box.appendChild(p)}
    const im=document.createElement('img');im.src='data:'+(d.mimeType||'image/png')+';base64,'+d.image;im.alt='AI द्वारा बनाई गई तस्वीर';im.style.cssText='display:block;max-width:100%;border-radius:12px;margin-top:8px';box.appendChild(im);
    const link=document.createElement('a');link.href=im.src;link.download='nohar-ai-image.png';link.className='chip';link.textContent='⬇ तस्वीर सेव करें';link.style.display='inline-block';link.style.marginTop='8px';box.appendChild(link);log.appendChild(box);log.scrollTop=log.scrollHeight;
    $('q').value='';$('fstat').textContent='तस्वीर तैयार है।';
  }catch(e){$('fstat').textContent='तस्वीर नहीं बनी: '+e.message}
}
$('makeImage').onclick=generateImage;
async function readSharedScreen(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){$('fstat').textContent='इस फोन में live screen capture उपलब्ध नहीं है। दूसरी ऐप का screenshot लेकर नीचे चुनें; मैं उसे पढ़ दूँगा।';setQ('इस स्क्रीनशॉट को पढ़कर समझाओ और जरूरी टेक्स्ट/त्रुटियाँ बताओ।');$('file').click();return}
  try{
    $('fstat').textContent='स्क्रीन शेयर चुनें और अनुमति दें…';
    const stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:1},audio:false});
    const video=document.createElement('video');video.srcObject=stream;video.muted=true;await video.play();
    await new Promise(ok=>setTimeout(ok,350));
    const canvas=document.createElement('canvas');canvas.width=Math.min(video.videoWidth,1600);canvas.height=Math.round(video.videoHeight*canvas.width/video.videoWidth);
    canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
    stream.getTracks().forEach(t=>t.stop());
    const data=canvas.toDataURL('image/jpeg',.82).split(',')[1];
    atts=[{type:'image',mimeType:'image/jpeg',data}];
    const promptText='इस शेयर की गई स्क्रीन को ध्यान से पढ़ो। दिखाई दे रहे टेक्स्ट, बटन, त्रुटि और जरूरी जानकारी को हिंदी में समझाओ।';
    bubble('u','📱 स्क्रीन पढ़ो और समझाओ');const out=bubble('a','स्क्रीन पढ़ रहा हूँ…');await run(promptText,out,{acc:'',srcs:[]});
  }catch(e){$('fstat').textContent=e.name==='NotAllowedError'?'स्क्रीन शेयर की अनुमति नहीं मिली।':'स्क्रीन पढ़ी नहीं जा सकी: '+e.message}
}
$('screenRead').onclick=readSharedScreen;
async function createPdf(){
  const last=[...log.querySelectorAll('.m.a')].filter(x=>!x.textContent.includes('…')).pop();
  if(!last){$('fstat').textContent='PDF बनाने के लिए पहले AI का जवाब चाहिए।';return}
  let wrap=null;
  try{
    $('fstat').textContent='PDF तैयार हो रही है…';
    await lazy('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js');
    wrap=document.createElement('div');wrap.style.cssText='background:#fff;color:#222;padding:24px;width:720px;font-family:Arial,sans-serif;line-height:1.6';
    const title=document.createElement('h2');title.textContent='Gopal Tiwari Nohar AI';wrap.appendChild(title);
    const copy=last.cloneNode(true);copy.querySelectorAll('button').forEach(x=>x.remove());copy.style.cssText='max-width:none;color:#222;background:#fff';wrap.appendChild(copy);document.body.appendChild(wrap);
    await html2pdf().set({margin:10,filename:'gopal-tiwari-nohar-ai.pdf',image:{type:'jpeg',quality:.95},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}}).from(wrap).save();
    $('fstat').textContent='PDF डाउनलोड हो गई।';
  }catch(e){$('fstat').textContent='PDF नहीं बनी: '+e.message}
  finally{if(wrap)wrap.remove()}
}
$('makePdf').onclick=createPdf;

const hdr=()=>({'Content-Type':'application/json'});
try{['gtn15_gkey','gtn15_qkey','gtn15_okey','gtn15_mkey','gtn15_ckey','gtn15_token','gtn15_worker'].forEach(k=>localStorage.removeItem(k))}catch{}
const loadScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('लाइब्रेरी लोड नहीं हुई, इंटरनेट जाँचिए'));document.head.appendChild(s)});
const _lz={};const lazy=src=>_lz[src]||(_lz[src]=loadScript(src).catch(e=>{delete _lz[src];throw e}));
function imgB64(f){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(f),release=()=>URL.revokeObjectURL(u);im.onload=()=>{try{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const ctx=c.getContext('2d');if(!ctx)throw Error('फोटो प्रोसेस नहीं हो पाई');ctx.drawImage(im,0,0,c.width,c.height);const data=c.toDataURL('image/jpeg',.85).split(',')[1];release();ok(data)}catch(e){release();no(e)}};im.onerror=()=>{release();no(Error('फोटो नहीं खुली'))};im.src=u})}
async function pdfText(f){
  if(!window.pdfjsLib){await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'}
  const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;let t='',low=[];
  for(let n=1;n<=Math.min(pdf.numPages,20);n++){const p=await pdf.getPage(n),s=(await p.getTextContent()).items.map(x=>x.str).join(' ').trim();if(s.length>35)t+='\n[Page '+n+'] '+s;else low.push(p)}
  if(low.length){
    if(!window.Tesseract)await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
    const w=await Tesseract.createWorker('eng+hin',1,{logger:m=>{if(m.status==='recognizing text')$('fstat').textContent='OCR '+Math.round((m.progress||0)*100)+'%'}});
    try{for(const p of low.slice(0,5)){const vp=p.getViewport({scale:1.6}),c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;t+='\n[OCR Page '+p.pageNumber+'] '+((await w.recognize(c)).data.text||'')}}finally{await w.terminate()}
    if(low.length>5)t+='\n[Note: OCR सिर्फ़ पहले 5 scanned पेज पर चला]'}
  return t.slice(0,60000)}
$('att').onclick=()=>$('file').click();
$('file').onchange=async e=>{for(const f of [...e.target.files]){if(atts.length>=3){$('fstat').textContent='अधिकतम 3 फाइलें।';break}
  try{$('fstat').textContent=f.name+' तैयार हो रही है…';
    if(f.type==='application/pdf'&&f.size>20*1024*1024)throw Error('PDF फ़ाइल 20 MB से छोटी रखें।');
    if(f.type.startsWith('image/')&&f.size>8*1024*1024)throw Error('तस्वीर 8 MB से छोटी रखें。');
    let item;
    if(f.type==='application/pdf')item={type:'pdf_text',name:f.name,text:await pdfText(f)};
    else if(['image/png','image/jpeg','image/webp'].includes(f.type))item={type:'image',mimeType:'image/jpeg',data:await imgB64(f)};
    else throw Error('सिर्फ़ PNG/JPEG/WEBP या PDF');
    if(JSON.stringify([...atts,item]).length>8_500_000)throw Error('कुल जुड़ी फाइलें बड़ी हैं। कम/छोटी फाइलें चुनें।');
    atts.push(item);
    $('fstat').textContent='जुड़ी फाइलें: '+atts.length}catch(x){$('fstat').textContent='त्रुटि: '+x.message}}
  e.target.value=''};
const speakable=md=>String(md).replace(/```[\s\S]*?```/g,' कोड ब्लॉक ').replace(/`([^`]*)`/g,'$1').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/\*\*|__|\*/g,'').replace(/^\s*#+\s*/gm,'').replace(/^\s*[-•]\s+/gm,'').replace(/\|/g,' ').replace(/\s+/g,' ').trim().slice(0,4000);
let ttsPaused=false;
function speakText(text,onend){
 if(!('speechSynthesis'in window)){$('fstat').textContent='इस फोन में आवाज़ उपलब्ध नहीं। Android Text-to-Speech चालू करें या Chrome में खोलें।';return}
 speechSynthesis.cancel();const t=speakable(text);if(!t)return;const rate=Number(store.get('gtn15_tts_rate','1'))||1,voiceName=store.get('gtn15_tts_voice',''),parts=t.match(/[^.!?।]+[.!?।]?/g)||[t];let i=0;
 const next=()=>{if(i>=parts.length){ttsPaused=false;updateTtsButton();if(onend)onend();return}const part=parts[i++].trim();if(!part){next();return}const dev=(part.match(/[\u0900-\u097F]/g)||[]).length,u=new SpeechSynthesisUtterance(part);u.lang=dev?'hi-IN':'en-IN';u.rate=rate;const vs=speechSynthesis.getVoices(),v=vs.find(x=>x.name===voiceName)||vs.find(x=>x.lang&&x.lang.toLowerCase().startsWith(dev?'hi':'en'));if(v)u.voice=v;u.onend=next;u.onerror=next;speechSynthesis.speak(u)};next();updateTtsButton()
}
function updateTtsButton(){if($('spk'))$('spk').textContent=ttsPaused?'▶ जारी रखें':(speechSynthesis&&speechSynthesis.speaking?'⏸ रोकें':'🔊 पढ़ें')}
$('spk').onclick=()=>{if(!('speechSynthesis'in window))return;if(speechSynthesis.speaking&&!speechSynthesis.paused){speechSynthesis.pause();ttsPaused=true;updateTtsButton()}else if(speechSynthesis.paused){speechSynthesis.resume();ttsPaused=false;updateTtsButton()}else{const last=[...hist].reverse().find(m=>m.role==='assistant');if(last)speakText(last.content)}};
let liveVoiceOn=false,liveRestart=false;
function stopLiveVoice(){
  liveVoiceOn=false;liveRestart=false;try{if(rec)rec.stop()}catch{}rec=null;
  try{if(speechSynthesis)speechSynthesis.cancel()}catch{}
  $('liveVoice').textContent='🎙️ Live Voice';$('mic').textContent='🎤';
}
function startLiveRecognition(){
  if(!liveVoiceOn||!SR)return;
  try{
    rec=new SR();rec.lang=mlang();rec.interimResults=false;rec.continuous=false;
    rec.onresult=e=>{
      const spoken=[...e.results].filter(x=>x.isFinal).map(x=>x[0].transcript).join(' ').trim();
      if(spoken&&liveVoiceOn){liveRestart=false;setQ(spoken);setTimeout(()=>{if(liveVoiceOn)ask()},150)}
    };
    rec.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted')$('fstat').textContent='Voice input: '+e.error};
    rec.onend=()=>{rec=null;if(liveVoiceOn&&liveRestart)setTimeout(startLiveRecognition,500);else if(liveVoiceOn&&$('send').textContent!=='⏹')setTimeout(startLiveRecognition,700)};
    rec.start();
  }catch(e){$('fstat').textContent='Live Voice इस ब्राउज़र में उपलब्ध नहीं: '+e.message;stopLiveVoice()}
}
$('liveVoice').onclick=()=>{
  if(liveVoiceOn){stopLiveVoice();return}
  if(!SR){$('fstat').textContent='इस WebView में continuous voice उपलब्ध नहीं। Chrome में खोलें या फोन के कीबोर्ड माइक का उपयोग करें।';return}
  liveVoiceOn=true;liveRestart=true;$('liveVoice').textContent='⏹ Live Voice बंद करें';$('fstat').textContent='सुन रहा हूँ… बोलना शुरू करें।';startLiveRecognition()
};

const isNative=()=>{try{return !!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())}catch{return false}};
const plug=n=>{try{const C=window.Capacitor;return(C.Plugins&&C.Plugins[n])||(C.registerPlugin?C.registerPlugin(n):null)}catch{return null}};
const cancelled=e=>!!e&&(e.name==='AbortError'||/cancel/i.test(e.message||''));
async function saveFile(name,text,mime){
  if(isNative()){const FS=plug('Filesystem'),SH=plug('Share');
    if(FS&&SH){try{const w=await FS.writeFile({path:name,data:text,directory:'CACHE',encoding:'utf8'});await SH.share({title:name,url:w.uri,dialogTitle:'सेव / शेयर करें'});return'native'}catch(e){if(cancelled(e))return'cancel'}}
    return(await copyText(text))?'copied':'fail'}
  try{if(/Android|iPhone|iPad/i.test(navigator.userAgent)&&navigator.canShare){const f=new File([text],name,{type:mime});if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return'share'}}}catch(e){if(cancelled(e))return'cancel'}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);return'download'}
async function shareText(text){
  if(isNative()){const SH=plug('Share');if(SH){try{await SH.share({text,dialogTitle:'जवाब शेयर करें'});return'native'}catch(e){if(cancelled(e))return'cancel'}}}
  try{if(navigator.share){await navigator.share({text});return'share'}}catch(e){if(cancelled(e))return'cancel'}
  return(await copyText(text))?'copied':'fail'}
const SAVE_MSG={native:'शेयर विंडो खुली: Drive/WhatsApp/Files चुनकर सेव करें।',share:'शेयर विंडो खुली।',download:'फाइल डाउनलोड हो गई।',copied:'फाइल नहीं बन सकी; टेक्स्ट कॉपी कर लिया।',fail:'सेव नहीं हो सका।',cancel:'रद्द किया।'};
const transcript=h=>h.map(m=>(m.role==='user'?'आप: ':'AI: ')+m.content).join('\n\n');
if($('exp'))$('exp').onclick=async()=>{const r=await saveFile('nohar-ai-chat.json',JSON.stringify({app:'gtn-ai',v:26,exported:new Date().toISOString(),current:hist,archived:sessions()},null,2),'application/json');$('st').textContent=SAVE_MSG[r]||''};
if($('prn'))$('prn').onclick=async()=>{if(isNative()||!('print' in window)){const r=await saveFile('nohar-ai-chat.txt',transcript(hist)||'(चैट खाली है)','text/plain');$('st').textContent=SAVE_MSG[r]||'';return}go('chat');setTimeout(()=>print(),150)};
const cleanMsgs=a=>(Array.isArray(a)?a:[]).filter(m=>m&&(m.role==='user'||m.role==='assistant')&&typeof m.content==='string'&&m.content).map(m=>({role:m.role,content:m.content.slice(0,20000)})).slice(-40);
function importChats(txt){let d;try{d=JSON.parse(txt)}catch{return'फाइल सही JSON नहीं है।'}
  const lists=[];if(Array.isArray(d))lists.push(d);else if(d&&typeof d==='object'){if(d.current)lists.push(d.current);(Array.isArray(d.archived)?d.archived:[]).forEach(x=>x&&lists.push(x.m))}
  const a=sessions();let n=0;
  lists.forEach(l=>{const m=cleanMsgs(l);if(!m.length)return;const t=titleOf(m);if(a.some(x=>x.t===t&&x.m.length===m.length))return;a.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),t,ts:Date.now()-n,m});n++});
  if(!n)return'कोई नई चैट नहीं मिली (या पहले से मौजूद हैं)।';saveSessions(a.sort((x,y)=>y.ts-x.ts));return n+' चैट इम्पोर्ट हुईं। "🕘 पुरानी चैट" में देखें।'}
if($('wipe'))$('wipe').onclick=async()=>{if(!confirm('सावधानी: चैट, Star किए जवाब, किताबों की शेल्फ, Forex/Share प्रगति, bookmarks और सभी सेटिंग इसी फोन से स्थायी रूप से हटेंगी। पहले JSON backup लें। आगे बढ़ें?'))return;const typed=prompt('गलती से डेटा मिटने से बचाने के लिए ठीक DELETE लिखें:');if(typed!=='DELETE'){$('st').textContent='डेटा सुरक्षित रखा गया; पुष्टि नहीं हुई।';return}try{Object.keys(localStorage).filter(k=>k.startsWith('gtn15_')||k.startsWith('gtn_')).forEach(k=>localStorage.removeItem(k))}catch{}try{if(window.caches)await Promise.all((await caches.keys()).map(k=>caches.delete(k)))}catch{}hist=[];done=[];shareDone=[];renderLog();$('st').textContent='ऐप का स्थानीय डेटा हटाया गया। ऐप दोबारा खोलने पर डेटा फिर से सेट कर सकते हैं।'};
if($('impb'))$('impb').onclick=()=>$('impf').click();
if($('impf'))$('impf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>5e6){$('st').textContent='फाइल बहुत बड़ी है (5MB से कम चाहिए)।';return}try{$('st').textContent=importChats(await f.text())}catch{$('st').textContent='फाइल पढ़ी नहीं जा सकी।'}};

const dailyData=[{title:'Support और Resistance',prompt:'आज का अभ्यास: Support और Resistance क्या हैं? Nifty के काल्पनिक उदाहरण से समझाओ और 3 सवाल पूछो।'},{title:'Candlestick',prompt:'आज का अभ्यास: Doji और Hammer candle में अंतर समझाओ और पहचानने का quiz लो।'},{title:'Forex Spread',prompt:'आज का अभ्यास: Forex में Bid, Ask और Spread को उदाहरण सहित समझाओ।'},{title:'Risk Management',prompt:'आज का अभ्यास: Position sizing और 1% risk rule समझाओ।'},{title:'Moving Average',prompt:'आज का अभ्यास: SMA और EMA में अंतर आसान हिंदी में समझाओ।'},{title:'Market News',prompt:'आज का अभ्यास: आर्थिक खबर का शेयर बाजार पर असर कैसे समझें? checklist दो।'},{title:'Compound Interest',prompt:'आज का अभ्यास: Compound interest को काल्पनिक उदाहरण से समझाओ।'}];
const tc=$('tcat');let toolsReady=false;
async function initTools(){if(!toolsReady){try{await lazy('./tools-data.js')}catch(x){$('tlist').textContent=x.message;return}[['','सभी श्रेणियाँ'],...[...new Set(tools.map(t=>t[0]))].map(c=>[c,c])].forEach(([v,n])=>{const o=document.createElement('option');o.value=v;o.textContent=n;tc.appendChild(o)});toolsReady=true}rTools()}
const toolFav=()=>{try{const a=JSON.parse(store.get('gtn15_toolfav','[]'));return Array.isArray(a)?a:[]}catch{return[]}};
function rTools(){const q=$('tsearch').value.toLowerCase(),c=tc.value,l=$('tlist');l.textContent='';const pop=$('tpopular');if(pop){pop.textContent='';if(!q&&!c){const seen=new Set();[...recent(),...tools.slice(0,8).map(t=>t[2])].forEach(n=>{const t=tools.find(x=>x[2]===n);if(!t||seen.has(n))return;seen.add(n);const b=document.createElement('button');b.className='chip';b.textContent=t[1]+' '+t[2];b.onclick=()=>useTool(t);pop.appendChild(b)})}}
  tools.filter(t=>(!c||t[0]===c)&&(t[2]+' '+t[3]).toLowerCase().includes(q)).forEach(t=>{const row=document.createElement('div');row.style.cssText='display:flex;gap:6px;align-items:center';const b=document.createElement('button');b.className='btn tl';b.style.flex='1';b.textContent=t[1]+' '+t[2];b.onclick=()=>useTool(t);const f=document.createElement('button');f.className='chip';f.textContent=toolFav().includes(t[2])?'★':'☆';f.setAttribute('aria-label','पसंदीदा टूल');f.onclick=()=>{const a=toolFav(),n=a.includes(t[2])?a.filter(x=>x!==t[2]):[t[2],...a];store.set('gtn15_toolfav',JSON.stringify(n));f.textContent=n.includes(t[2])?'★':'☆'};row.append(b,f);l.appendChild(row)});const fav=tools.filter(t=>toolFav().includes(t[2]));if(fav.length&&!q&&!c){const h=document.createElement('h4');h.textContent='★ पसंदीदा टूल';l.prepend(h)}$('tcount').textContent=tools.filter(t=>(!c||t[0]===c)&&(t[2]+' '+t[3]).toLowerCase().includes(q)).length+' टूल मिले';rRecent()}
const recent=()=>{try{const a=JSON.parse(store.get('gtn15_recent','[]'));return Array.isArray(a)?a:[]}catch{return[]}};
function rRecent(){const w=$('trecent');w.textContent='';if($('tsearch').value||tc.value)return;const items=recent().map(n=>tools.find(x=>x[2]===n)).filter(Boolean);if(!items.length)return;const lb=document.createElement('span');lb.className='note';lb.textContent='हाल में:';lb.style.alignSelf='center';w.appendChild(lb);items.forEach(t=>{const b=document.createElement('button');b.className='chip';b.textContent=t[1]+' '+t[2];b.onclick=()=>useTool(t);w.appendChild(b)})}
function useTool(t){store.set('gtn15_recent',JSON.stringify([t[2],...recent().filter(x=>x!==t[2])].slice(0,6)));setQ(t[3]);go('chat');$('q').focus()}
$('tsearch').oninput=()=>toolsReady&&rTools();tc.onchange=()=>toolsReady&&rTools();

let done=[];try{done=JSON.parse(store.get('gtn15_fx','[]'))}catch{}
let shareDone=[];try{shareDone=JSON.parse(store.get('gtn15_share_done','[]'))}catch{}
let acadType=store.get('gtn15_acad_type','share'),cur=Math.max(0,Number(store.get(acadType==='share'?'gtn15_share_cur':'gtn15_fx_cur','0'))||0),acadReady=false;
async function initAcad(){if(!acadReady){try{await Promise.all([lazy('./share-market-data.js?v=allshares14'),lazy('./forex-data.js?v=forex200')])}catch(x){$('lesson').textContent='पाठ्यक्रम लोड नहीं हुआ: '+x.message;return}acadReady=true}$('academyTitle').textContent=acadType==='forex'?'Forex सीखें':'भारतीय शेयर बाज़ार सीखें';rAcad()}
$('lessonPrev').onclick=()=>{if(cur>0){cur--;store.set(acadType==='share'?'gtn15_share_cur':'gtn15_fx_cur',String(cur));rAcad()}};
$('lessonNext').onclick=()=>{const max=acadType==='share'?shareLessons.length:forexLessons.length;if(cur<max-1){cur++;store.set(acadType==='share'?'gtn15_share_cur':'gtn15_fx_cur',String(cur));rAcad()}};
function rAcad(){const L=acadType==='share'?shareLessons:forexLessons,c=$('lessonList'),a=$('lesson'),completed=acadType==='share'?shareDone:done;
  $('prog').textContent=(acadType==='share'?'शेयर बाजार · ':'Forex · ')+completed.length+' / '+L.length+' पाठ पूरे';c.textContent='';a.textContent='';
  cur=Math.max(0,Math.min(cur,L.length-1));const first=Math.floor(cur/10)*10,last=Math.min(first+10,L.length);
  for(let i=first;i<last;i++){const l=L[i],b=document.createElement('button');b.className='chip'+(i===cur?' on':'');b.textContent=(completed.includes(i)?'✓ ':'')+(i+1);b.title=acadType==='share'?l.title:l[0];b.onclick=()=>{cur=i;store.set(acadType==='share'?'gtn15_share_cur':'gtn15_fx_cur',String(cur));rAcad()};c.appendChild(b)}
  $('lessonPrev').disabled=cur===0;$('lessonNext').disabled=cur===L.length-1;
  const l=L[cur],add=(tag,txt,cls)=>{const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;a.appendChild(e);return e};
  let marks=[];try{marks=JSON.parse(store.get('gtn_lesson_bookmarks','[]'))}catch{}
  const saved=$('lessonBookmarks');saved.textContent='';marks.filter(k=>k.startsWith(acadType+':')).forEach(k=>{const n=Number(k.split(':')[1]);if(!Number.isInteger(n)||!L[n])return;const b=document.createElement('button');b.className='chip';b.textContent='★ '+(acadType==='share'?L[n].title:L[n][0]);b.onclick=()=>{cur=n;store.set(acadType==='share'?'gtn15_share_cur':'gtn15_fx_cur',String(cur));rAcad()};saved.appendChild(b)});
  const controls=add('div','','chips'),mark=add('button',completed.includes(cur)?'✓ पूरा हुआ':'○ पूरा चिह्नित करें','chip');
  mark.onclick=()=>{if(!completed.includes(cur))completed.push(cur);store.set(acadType==='share'?'gtn15_share_done':'gtn15_fx',JSON.stringify(completed));rAcad()};
  const key=acadType+':'+cur,fav=add('button',marks.includes(key)?'★ पसंदीदा':'☆ Bookmark','chip');
  fav.onclick=()=>{const a=marks.includes(key)?marks.filter(x=>x!==key):[...marks,key];store.set('gtn_lesson_bookmarks',JSON.stringify(a));rAcad()};controls.append(mark,fav);
  if(acadType==='share'){
    add('div','पाठ '+(cur+1)+' / '+L.length+' · '+l.module,'note');add('h3',l.title);add('div',l.level,'note');add('p',l.learn);add('h4','उदाहरण');add('p',l.examples);add('p','याद रखें: '+l.remember);
  }else{
    add('div','पाठ '+(cur+1)+' / '+L.length+' · '+l[1],'note');add('h3',l[0]);const body=add('div','');mdInto(body,l[2]);add('h4','Worked example / अभ्यास');mdInto(add('div',''),l[3]);add('h4','गहरी लेकिन छोटी Summary');add('p',l[8]||l[4]);add('h4','Sources / मूल स्रोत');const src=add('div','');src.className='course-sources';(l[9]||[]).forEach(x=>{if(!x||!/^https:\/\//.test(x.url||''))return;const a=document.createElement('a');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=x.title||x.url;src.appendChild(a);src.appendChild(document.createElement('br'))});const v=document.createElement('div');v.innerHTML=chartIllustration(cur);a.appendChild(v);
  }
  const question=acadType==='share'?l.question:l[5],options=acadType==='share'?l.options:l[6],answer=acadType==='share'?l.answer:l[7];
  add('h4','अपनी समझ जाँचें');add('p','प्रश्न: '+question);const res=add('div','','note');
  [...options].sort(()=>Math.random()-.5).forEach(o=>{const b=add('button',o,'btn tl');b.onclick=()=>{if(o===answer){res.textContent='सही जवाब ✓';if(!completed.includes(cur)){completed.push(cur);store.set(acadType==='share'?'gtn15_share_done':'gtn15_fx',JSON.stringify(completed));$('prog').textContent=(acadType==='share'?'शेयर बाजार · ':'Forex · ')+completed.length+' / '+L.length+' पाठ पूरे'}}else res.textContent='फिर से सोचिए। पाठ दोबारा पढ़कर कोशिश करें।'}});
  add('p','यह शिक्षा के लिए है, निवेश सलाह नहीं। वास्तविक निवेश से पहले स्वतंत्र जाँच करें।','note')
}

const LIB={src:'ia',lang:'hi',page:1,next:null,q:''};
const shelf=()=>{try{return JSON.parse(store.get('gtn15_shelf','[]'))}catch{return[]}};
function rShelf(){const s=shelf(),d=$('lshelf');d.textContent='';if(!s.length){d.textContent='⭐ दबाकर किताब यहाँ सेव करें।';return}
  s.forEach((b,i)=>{const r=document.createElement('div'),a=document.createElement('a'),x=document.createElement('button');a.href=b.u;a.target='_blank';a.rel='noopener noreferrer';a.textContent=b.t;a.style.color='var(--rose)';x.className='link';x.textContent='✕';x.setAttribute('aria-label','हटाएँ');x.onclick=()=>{const n=shelf();n.splice(i,1);store.set('gtn15_shelf',JSON.stringify(n));rShelf()};r.append(a,x);d.appendChild(r)})}
function star(b){const s=shelf();if(!s.some(x=>x.u===b.page)){s.push({t:b.t,u:b.page});store.set('gtn15_shelf',JSON.stringify(s))}rShelf()}
function bk(b){const d=document.createElement('div');d.className='bk';const t=document.createElement('b');t.textContent=b.t;const a=document.createElement('div');a.className='note';a.textContent=b.a||'';const r=document.createElement('div');r.className='bkb';
  [...b.btns,['⭐',()=>star(b),0]].forEach(([n,f,u])=>{const e=document.createElement(u?'a':'button');e.className='chip';e.textContent=n;if(u){e.href=u;e.target='_blank';e.rel='noopener noreferrer'}else e.onclick=f;r.appendChild(e)});d.append(t,a,r);return d}
async function libGut(more){const p=new URLSearchParams({languages:LIB.lang,sort:'popular'});if(LIB.q)p.set('search',LIB.q);
  const d=await(await fetch(more&&LIB.next?LIB.next:'https://gutendex.com/books/?'+p)).json();LIB.next=d.next;
  return(d.results||[]).map(b=>{const f=b.formats||{},g=k=>Object.entries(f).find(([m])=>m.startsWith(k))?.[1];
    return{t:b.title,a:(b.authors||[]).map(x=>x.name).join(', '),page:'https://www.gutenberg.org/ebooks/'+b.id,btns:[['PDF',0,g('application/pdf')],['EPUB',0,g('application/epub')],['Kindle',0,g('application/x-mobipocket')],['पढ़ें',0,g('text/html')]].filter(x=>x[2])}})}
async function libGoogle(more){
  const p=new URLSearchParams({q:LIB.q||'subject:fiction',filter:'free-ebooks',langRestrict:LIB.lang==='hi'?'hi':'en',maxResults:'20',startIndex:String(more&&LIB.next?LIB.next:0)});
  const d=await(await fetch('https://www.googleapis.com/books/v1/volumes?'+p)).json();
  LIB.next=(d.items&&d.items.length===20)?(more&&LIB.next?LIB.next:0)+20:null;
  return(d.items||[]).map(x=>{
    const v=x.volumeInfo||{},a=x.accessInfo||{},btns=[];
    const read=a.webReaderLink||v.infoLink;
    if(read)btns.push(['मुफ़्त पढ़ें',0,read]);
    if(a.pdf&&a.pdf.isAvailable&&a.pdf.downloadLink)btns.push(['PDF डाउनलोड',0,a.pdf.downloadLink]);
    if(a.epub&&a.epub.isAvailable&&a.epub.downloadLink)btns.push(['EPUB डाउनलोड',0,a.epub.downloadLink]);
    return{t:v.title||'बिना शीर्षक',a:(v.authors||[]).join(', ')+(v.description?' · '+v.description.slice(0,220):''),page:read||v.infoLink||'https://books.google.com/',btns};
  }).filter(x=>x.btns.length);
}
async function iaPdf(id){const s=$('lstat');s.textContent='PDF खोज रही है…';
  try{const m=await(await fetch('https://archive.org/metadata/'+id)).json();const f=(m.files||[]).find(x=>/PDF/i.test(x.format||'')&&!/encrypted/i.test(x.format));
    if(!f){s.textContent='इस किताब में PDF नहीं मिला। "खोलें" से देखें।';return}
    const a=document.createElement('a');a.href='https://archive.org/download/'+id+'/'+f.name.split('/').map(encodeURIComponent).join('/');a.target='_blank';a.rel='noopener noreferrer';a.textContent='⬇ PDF डाउनलोड करें';a.style.color='var(--rose)';s.textContent='';s.appendChild(a)}
  catch{s.textContent='PDF नहीं मिली, इंटरनेट जाँचिए।'}}
async function libIA(more){LIB.page=more?LIB.page+1:1;
  const lg=LIB.lang==='hi'?'(language:Hindi OR language:hin OR language:hi)':'(language:English OR language:eng OR language:en)';
  let q='mediatype:texts AND '+lg+' AND (possible-copyright-status:NOT_IN_COPYRIGHT OR licenseurl:*publicdomain* OR licenseurl:*creativecommons*)';
  const w=LIB.q.replace(/[^\p{L}\p{N} ]/gu,' ').trim();if(w)q+=' AND ('+w+')';
  const p=new URLSearchParams({q,rows:20,page:LIB.page,output:'json'});['identifier','title','creator'].forEach(x=>p.append('fl[]',x));p.append('sort[]','downloads desc');
  const docs=(await(await fetch('https://archive.org/advancedsearch.php?'+p)).json()).response.docs||[];LIB.next=docs.length===20;
  return docs.map(x=>({t:x.title,a:[].concat(x.creator||[]).join(', '),page:'https://archive.org/details/'+x.identifier,btns:[['PDF डाउनलोड',()=>iaPdf(x.identifier),0],['खोलें',0,'https://archive.org/details/'+x.identifier]]}))}
async function libWiki(more){
  const base=LIB.lang==='hi'?'https://hi.wikisource.org/w/api.php':'https://en.wikisource.org/w/api.php';
  const p=new URLSearchParams({action:'query',list:'search',srsearch:LIB.q||'हिंदी साहित्य',srnamespace:'0',srlimit:'20',format:'json',origin:'*'});
  if(more&&LIB.next)p.set('sroffset',String(LIB.next));
  const d=await(await fetch(base+'?'+p)).json(),rows=d.query?.search||[];
  LIB.next=d.continue?.sroffset||null;
  const host=LIB.lang==='hi'?'https://hi.wikisource.org':'https://en.wikisource.org';
  return rows.map(x=>({t:x.title,a:String(x.snippet||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&amp;/g,'&'),page:host+'/wiki/'+encodeURIComponent(x.title.replace(/ /g,'_')),btns:[['पढ़ें',0,host+'/wiki/'+encodeURIComponent(x.title.replace(/ /g,'_'))]]}));
}
async function libGo(more){const l=$('lres'),s=$('lstat');if(!more)l.textContent='';s.textContent='खोज रही है…';
  try{const a=await(LIB.src==='gut'?libGut(more):LIB.src==='wiki'?libWiki(more):LIB.src==='gbooks'?libGoogle(more):libIA(more));a.forEach(b=>l.appendChild(bk(b)));s.textContent=a.length?'':'कोई किताब नहीं मिली। दूसरा शब्द या स्रोत आज़माइए।';$('lmore').hidden=!(LIB.next&&a.length)}
  catch{s.textContent='किताबें लोड नहीं हुईं। इंटरनेट जाँचिए या बाद में कोशिश कीजिए।';$('lmore').hidden=true}}
$('lsrc').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;LIB.src=b.dataset.s;$('lsrc').querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));libGo(0)};
$('llang').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;LIB.lang=b.dataset.l;$('llang').querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));libGo(0)};
$('lq').onkeydown=e=>{if(e.key==='Enter'){LIB.q=$('lq').value.trim();libGo(0)}};
$('lmore').onclick=()=>libGo(1);
$('offask').onclick=offlineStudy;
$('offq').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();offlineStudy()}});
$('send').onclick=ask;
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask()}});
$('clear').onclick=()=>{hist=[];saveHist();log.textContent='';bubble('a','चैट साफ़ हो गई।')};

const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,nativeOn=false;
const setMic=on=>{$('mic').textContent=on?'⏹':'🎤'};
const nativeSR=()=>{try{const C=window.Capacitor;if(!(C&&C.isNativePlatform&&C.isNativePlatform()))return null;return (C.Plugins&&C.Plugins.SpeechRecognition)||(C.registerPlugin?C.registerPlugin('SpeechRecognition'):null)}catch{return null}};
async function micNative(P){
  if(nativeOn){nativeOn=false;try{await P.stop()}catch{}setMic(false);return}
  try{const a=await P.available();if(!a||!a.available)throw 0}catch{bubble('e','इस फोन में बोलकर लिखना उपलब्ध नहीं है। Google ऐप/Speech Services अपडेट करें, या कीबोर्ड का माइक इस्तेमाल करें।');return}
  try{
    const pm=await P.requestPermissions();if(pm&&pm.speechRecognition&&pm.speechRecognition!=='granted'){bubble('e','माइक की अनुमति दें: फोन Settings > Apps > Nohar AI > Permissions।');return}
    try{await P.removeAllListeners()}catch{}
    P.addListener('partialResults',d=>{if(d&&d.matches&&d.matches[0])setQ(d.matches[0])});
    P.addListener('listeningState',d=>{if(d&&d.status==='stopped'){nativeOn=false;setMic(false)}});
    nativeOn=true;setMic(true);await P.start({language:mlang(),partialResults:true,popup:false,maxResults:1})
  }catch(e){nativeOn=false;setMic(false);bubble('e','माइक शुरू नहीं हुआ: '+(e&&e.message||e))}}
$('mic').onclick=()=>{
  const P=nativeSR();if(P){micNative(P);return}
  if(!SR){bubble('e','इस ब्राउज़र में बोलकर लिखना उपलब्ध नहीं है।');return}
  if(rec){rec.stop();return}
  rec=new SR();rec.lang=mlang();rec.interimResults=true;
  rec.onresult=e=>{setQ([...e.results].map(r=>r[0].transcript).join(''))};
  rec.onend=()=>{rec=null;setMic(false)};rec.onerror=()=>{rec=null;setMic(false)};
  setMic(true);rec.start();
};

$('theme').onchange=()=>{store.set('gtn15_theme',$('theme').value);applyPrefs()};
$('fsize').onchange=()=>{store.set('gtn15_fs',$('fsize').value);applyPrefs()};
$('mlang').onchange=()=>store.set('gtn15_mlang',$('mlang').value);
$('q').addEventListener('input',grow);
addEventListener('offline',()=>{$('fstat').textContent='⚠ इंटरनेट नहीं है; AI जवाब नहीं देगा।'});
addEventListener('online',()=>{if($('fstat').textContent.startsWith('⚠ इंटरनेट'))$('fstat').textContent='';if(curScreen==='offline')offline()});
function offline(){
  const online=navigator.onLine;
  const controlled=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);
  const cached=controlled;
  $('offmsg').textContent=(online?'🟢 ऑनलाइन — डिवाइस में नेटवर्क कनेक्शन उपलब्ध है। ':'🔴 ऑफ़लाइन — डिवाइस में नेटवर्क कनेक्शन नहीं है। ')+
    (cached?'ऐप का shell cache उपलब्ध है। ':'ऐप का shell cache अभी confirm नहीं है। ')+
    'पुरानी चैट और कैश किए हुए पाठ फोन में पढ़ सकते हैं। Forex, शेयर बाज़ार के पाठ और 25 चार्ट स्थानीय फ़ाइलों से खुलते हैं। AI के नए जवाब और ऑनलाइन पुस्तक खोज के लिए इंटरनेट चाहिए।';
}
async function offlineStudy(){
  const q=$('offq').value.trim(),out=$('offanswer');out.textContent='';
  if(!q){out.textContent='पहले कोई सवाल लिखें, जैसे “support resistance क्या है?”';return}
  out.textContent='फोन में सेव पाठ खोजे जा रहे हैं…';
  try{
    await Promise.all([lazy('./share-market-data.js?v=allshares14'),lazy('./forex-data.js?v=allshares13')]);
    const words=q.toLocaleLowerCase('hi').match(/[\p{L}\p{N}]+/gu)||[];
    const rows=[];
    if(typeof forexLessons!=='undefined')forexLessons.forEach((x,i)=>rows.push({course:'Forex',title:x[0],body:[x[2],x[3],x[8]||x[4]].filter(Boolean).join(' '),index:i}));
    if(typeof shareLessons!=='undefined')shareLessons.forEach((x,i)=>rows.push({course:'शेयर बाज़ार',title:x.title,body:[x.learn,x.examples,x.remember].filter(Boolean).join(' '),index:i}));
    const ranked=rows.map(x=>{const hay=(x.title+' '+x.body).toLocaleLowerCase('hi');return {...x,score:words.reduce((n,w)=>n+(hay.includes(w)?1:0),0)}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,4);
    out.textContent='';
    if(!ranked.length){out.textContent='इस सवाल से मिलता पाठ फोन में नहीं मिला। कोई दूसरा शब्द आज़माएँ। यह सहायक सेव किए गए पाठ खोजता है; यह पूरा generative AI मॉडल नहीं है।';return}
    const note=document.createElement('p');note.className='note';note.textContent='ऑफ़लाइन पाठ-सहायक · जवाब नीचे आपके डाउनलोड/कैश किए गए पाठों से मिले हैं; यह नया AI-generated उत्तर नहीं है।';out.appendChild(note);
    ranked.forEach(x=>{const card=document.createElement('div');card.className='bk';const h=document.createElement('b');h.textContent=x.course+' · '+x.title;const p=document.createElement('p');p.textContent=x.body.slice(0,900);card.append(h,p);out.appendChild(card)});
  }catch(e){out.textContent='ऑफ़लाइन पाठ अभी उपलब्ध नहीं हुए। ऐप को एक बार इंटरनेट पर खोलकर पाठ लोड/कैश करें, फिर कोशिश करें।'}
}

let _warm=0;function warm(){const b=location.protocol==='capacitor:'?API_ORIGIN:location.origin;if(Date.now()-_warm<120000)return;_warm=Date.now();try{const o=new URL(b).origin;if(!document.querySelector('link[rel=preconnect][href="'+o+'"]')){const l=document.createElement('link');l.rel='preconnect';l.href=o;l.crossOrigin='anonymous';document.head.appendChild(l)}}catch{}fetch(b+'/health',{cache:'no-store'}).catch(()=>{})}
async function refreshModels(){
  try{
    const r=await fetch(wurl()+'/api/models',{cache:'no-store'});if(!r.ok)return;
    const d=await r.json(),sel=$('mode'),note=document.querySelector('#modelNote');
    sel.textContent='';
    if(Array.isArray(d.models)&&d.models.length){
      d.models.forEach(m=>{const o=document.createElement('option');o.value=m.id;o.textContent=m.label;sel.appendChild(o)});
      sel.disabled=false;
    }else{
      const o=document.createElement('option');o.value='unavailable';o.textContent='AI मॉडल उपलब्ध नहीं';sel.appendChild(o);sel.disabled=true;
    }
    if(note)note.textContent=(d.models&&d.models.length?'उपलब्ध मॉडल: '+d.models.map(m=>m.provider).filter((v,i,a)=>a.indexOf(v)===i).join(', '):'अभी कोई AI मॉडल उपलब्ध नहीं है।');
  }catch{const note=document.querySelector('#modelNote');if(note)note.textContent='AI मॉडल की स्थिति नहीं मिल सकी। इंटरनेट कनेक्शन जाँचकर दोबारा खोलें।'}
}
setTimeout(warm,600);setTimeout(refreshModels,900);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){warm();refreshModels()}});
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
 let updateReg=null,updateNotice=null;
 const showUpdateNotice=()=>{
  if(!updateNotice){
   updateNotice=document.createElement('div');
   updateNotice.setAttribute('role','status');
   updateNotice.style.cssText='position:fixed;z-index:120;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:540px;margin:auto;padding:12px;border:1px solid var(--gold);border-radius:14px;background:var(--card);color:var(--ink);box-shadow:0 8px 28px #0003;display:flex;gap:8px;align-items:center;flex-wrap:wrap';
   const msg=document.createElement('span');msg.textContent='ऐप का नया अपडेट उपलब्ध है।';msg.style.cssText='flex:1;min-width:150px;font-weight:600';
   const reload=document.createElement('button');reload.className='chip on';reload.textContent='↻ अपडेट लागू करें';reload.onclick=()=>location.reload();
   const cache=document.createElement('button');cache.className='chip';cache.textContent='कैश रीफ़्रेश';cache.onclick=async()=>{cache.disabled=true;cache.textContent='रीफ़्रेश…';try{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('gtn-ai-shell-')).map(k=>caches.delete(k)));if(updateReg)await updateReg.update();location.reload()}catch(e){cache.disabled=false;cache.textContent='कैश रीफ़्रेश';msg.textContent='कैश रीफ़्रेश नहीं हुआ। अपडेट लागू करें दबाएँ।'}};
   updateNotice.append(msg,reload,cache);document.body.appendChild(updateNotice);
  }
  updateNotice.hidden=false;
 };
 navigator.serviceWorker.register('./service-worker.js').then(reg=>{
  updateReg=reg;
  const check=()=>{if(reg.waiting&&navigator.serviceWorker.controller)showUpdateNotice()};
  check();
  reg.addEventListener('updatefound',()=>{
   const worker=reg.installing;if(!worker)return;
   worker.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)showUpdateNotice()});
  });
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})});
 }).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(curScreen==='offline')offline()});
}
if(!$(curScreen)||!$(curScreen).classList.contains('screen'))curScreen='home';try{history.replaceState({s:curScreen},'')}catch{}show(curScreen);

 // Voice preferences and status.
 const addEnh=(p,t,a={},s='')=>{const e=document.createElement(t);Object.entries(a).forEach(([k,v])=>k==='class'?e.className=v:k==='style'?e.style.cssText=v:e.setAttribute(k,v));if(s)e.textContent=s;p.appendChild(e);return e};
 const stl=addEnh(document.head,'style',{});stl.textContent='.enhbox{display:grid;gap:8px;margin:10px 0}.enhgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.voice-status{padding:8px;border:1px solid var(--line);border-radius:10px;font-size:13px;background:var(--card)}.lesson-progress{height:8px;background:var(--line);border-radius:8px;overflow:hidden;margin:6px 0}.lesson-progress span{display:block;height:100%;background:var(--rose)}.m.md pre{position:relative;padding-top:34px}html{letter-spacing:var(--letter-space,0)}.high-contrast{filter:contrast(1.18)}.act-more{display:inline-block}.act-more>summary{display:inline-block;list-style:none;cursor:pointer;border:1px solid var(--line);border-radius:999px;padding:5px 12px;color:var(--mute);font-size:13px}.act-more[open]{display:block}.act-more[open]>summary{margin-bottom:5px}.act-more .chip{margin:2px}';
 const voiceBox=addEnh($('chat'),'div',{class:'voice-status'},'🔊 आवाज़ फोन के TTS engine से उपलब्ध होगी।');
 const vr=addEnh($('chat'),'div',{class:'tb'}),rate=addEnh(vr,'select');[['0.75','धीमी 0.75×'],['0.9','0.9×'],['1','सामान्य 1×'],['1.15','तेज़ 1.15×'],['1.3','बहुत तेज़ 1.3×']].forEach(([v,n])=>addEnh(rate,'option',{value:v},n));rate.value=store.get('gtn15_tts_rate','1');rate.onchange=()=>store.set('gtn15_tts_rate',rate.value);
 const voice=addEnh(vr,'select');function refreshTtsVoices(){if(!('speechSynthesis'in window))return;voice.textContent='';addEnh(voice,'option',{value:''},'फोन की डिफ़ॉल्ट आवाज़');speechSynthesis.getVoices().forEach(v=>{const o=addEnh(voice,'option',{value:v.name},v.name+' · '+v.lang);if(v.name===store.get('gtn15_tts_voice',''))o.selected=true})}if('speechSynthesis'in window){speechSynthesis.onvoiceschanged=refreshTtsVoices;refreshTtsVoices()}voice.onchange=()=>store.set('gtn15_tts_voice',voice.value);
 const liveStatus=addEnh($('chat'),'div',{class:'voice-status','aria-live':'polite'},'🎙️ माइक बंद है। अनुमति/स्थिति यहाँ दिखेगी।');const oldLive=$('liveVoice').onclick;$('liveVoice').onclick=()=>{oldLive();setTimeout(()=>{liveStatus.textContent=liveVoiceOn?'🟢 सुन रहा हूँ… बोलिए।':'माइक बंद। Android Settings → Apps → Nohar AI/Chrome → Permissions → Microphone → Allow करें। WebView में न चले तो Chrome में खोलें।'},80)};document.addEventListener('visibilitychange',()=>{if(document.hidden&&liveVoiceOn)liveStatus.textContent='⏸ Background में Android/browser माइक रोक सकता है; वापस आने पर जाँचें।'});
 // Settings presets, contrast, letter spacing, startup screen, storage meter.
 const cfg=$('cfg').querySelector('.panel'),prefs=addEnh(cfg,'div',{class:'enhbox'});addEnh(prefs,'h3',{},'जवाब के तैयार प्रीसेट');const presets=addEnh(prefs,'div',{class:'chips'});
 [['सरल हिंदी','सरल हिंदी में छोटे वाक्य और रोज़मर्रा के उदाहरण दो।'],['विस्तार से','विषय को क्रमवार, विस्तार, उदाहरण और सारांश सहित समझाओ।'],['संक्षिप्त','सीधा और संक्षिप्त उत्तर दो; जरूरी बातें बुलेट में रखो।'],['तकनीकी','तकनीकी शब्द, मान्यताएँ, सीमाएँ और जोखिम स्पष्ट करो।']].forEach(([n,v])=>addEnh(presets,'button',{class:'chip'},n).onclick=()=>{$('customInstructions').value=v;store.set('gtn15_custom_instructions',v);$('st').textContent=n+' प्रीसेट सेव हुआ।'});
 const grid=addEnh(prefs,'div',{class:'enhgrid'});addEnh(grid,'label',{},'कंट्रास्ट');const contrast=addEnh(grid,'select');[['normal','सामान्य'],['high','अधिक कंट्रास्ट']].forEach(([v,n])=>addEnh(contrast,'option',{value:v},n));contrast.value=store.get('gtn15_contrast','normal');document.documentElement.classList.toggle('high-contrast',contrast.value==='high');contrast.onchange=()=>{store.set('gtn15_contrast',contrast.value);document.documentElement.classList.toggle('high-contrast',contrast.value==='high')};
 addEnh(grid,'label',{},'अक्षर दूरी');const spacing=addEnh(grid,'select');[['0','सामान्य'],['.03em','थोड़ी'],['.06em','ज्यादा']].forEach(([v,n])=>addEnh(spacing,'option',{value:v},n));spacing.value=store.get('gtn15_letter_space','0');document.documentElement.style.setProperty('--letter-space',spacing.value);spacing.onchange=()=>{store.set('gtn15_letter_space',spacing.value);document.documentElement.style.setProperty('--letter-space',spacing.value)};
 addEnh(grid,'label',{},'ऐप खुलने पर');const startup=addEnh(grid,'select');[['home','होम'],['chat','सीधी चैट'],['india','इंडियन शेयर बाजार'],['forex','फॉरेक्स']].forEach(([v,n])=>addEnh(startup,'option',{value:v},n));startup.value=store.get('gtn15_start_screen','home');startup.onchange=()=>store.set('gtn15_start_screen',startup.value);
 const storage=addEnh(prefs,'p',{class:'note'});let bytes=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);bytes+=(k.length+(localStorage.getItem(k)||'').length)*2}}catch{}storage.textContent='अनुमानित ऐप स्टोरेज: '+(bytes/1024).toFixed(1)+' KB · वास्तविक सीमा browser/device पर निर्भर।';
 const importMode=addEnh($('impb').parentElement,'select',{'aria-label':'इम्पोर्ट तरीका'});addEnh(importMode,'option',{value:'merge'},'मौजूदा चैट में जोड़ें');addEnh(importMode,'option',{value:'replace'},'पुरानी चैट बदलें');const importBase=importChats;importChats=function(txt){if(importMode.value!=='replace')return importBase(txt);if(!confirm('पुरानी archived चैट बदलें? वर्तमान चैट सुरक्षित रहेगी।'))return'इम्पोर्ट रद्द किया; पुराना डेटा सुरक्षित है।';let d;try{d=JSON.parse(txt)}catch{return'फाइल सही JSON नहीं है।'}const arr=Array.isArray(d)?d:(d&&Array.isArray(d.archived)?d.archived.map(x=>x.m):[]),clean=arr.map(x=>({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:titleOf(cleanMsgs(x)),ts:Date.now(),m:cleanMsgs(x)})).filter(x=>x.m.length);saveSessions(clean);return clean.length+' चैट से पुरानी सूची बदली गई।'};
 // Learning search and completion percentage.
 const learnTools=addEnh($('lessonList').parentElement,'div',{class:'enhbox'}),learnSearch=addEnh(learnTools,'input',{type:'search',placeholder:'200 पाठों में विषय/शब्द खोजें…'}),learnStatus=addEnh(learnTools,'p',{class:'note'}),progress=addEnh(learnTools,'div',{class:'lesson-progress'}),progressFill=addEnh(progress,'span');
 const rAcadBase=rAcad;rAcad=function(){rAcadBase();const L=acadType==='share'?shareLessons:forexLessons,D=acadType==='share'?shareDone:done;progressFill.style.width=(100*D.length/Math.max(1,L.length))+'%';learnStatus.textContent='पाठ '+(cur+1)+': '+(acadType==='share'?L[cur].title:L[cur][0])+' · '+D.length+'/'+L.length+' पूरे';if(learnSearch.value)filterLessons()};
 function filterLessons(){const L=acadType==='share'?shareLessons:forexLessons,q=learnSearch.value.toLowerCase(),rows=L.map((l,i)=>({i,t:acadType==='share'?l.title:l[0],body:acadType==='share'?l.learn:l[2]})).filter(x=>!q||(x.t+' '+x.body).toLowerCase().includes(q));$('lessonList').textContent='';rows.slice(0,100).forEach(x=>{const b=addEnh($('lessonList'),'button',{class:'chip'},(x.i+1)+'. '+x.t);b.onclick=()=>{cur=x.i;store.set(acadType==='share'?'gtn15_share_cur':'gtn15_fx_cur',String(cur));rAcad()}});learnStatus.textContent='मिले '+rows.length+' पाठ'}learnSearch.oninput=filterLessons;
 // Daily practice history.
 const dh=addEnh($('dailyLearn').parentElement,'button',{class:'chip'},'📚 पुराने अभ्यास');dh.onclick=()=>{const box=document.getElementById('dailyHistoryBox')||addEnh($('dailyLearn').parentElement,'div',{class:'bk',id:'dailyHistoryBox'});box.textContent='';let a=[];try{a=JSON.parse(store.get('gtn15_daily_history','[]'))}catch{}if(!a.length){box.textContent='अभी अभ्यास इतिहास नहीं है।';return}a.slice(0,30).forEach(x=>addEnh(box,'button',{class:'chip'},x.date+' · '+x.title).onclick=()=>{setQ(x.prompt);go('chat')})};
 $('dailyLearn').addEventListener('click',()=>{const d=dailyData[(new Date().getDate()+new Date().getMonth()*31)%dailyData.length];let a=[];try{a=JSON.parse(store.get('gtn15_daily_history','[]'))}catch{}a.unshift({date:new Date().toLocaleDateString('hi-IN'),title:d.title,prompt:d.prompt});store.set('gtn15_daily_history',JSON.stringify(a.slice(0,60)))});
 // Market watchlist and sector filtering (only the 21 verified curated symbols are listed).
 const imk=$('india').querySelector('.mk'),mt=addEnh(imk,'div',{class:'enhbox'}),sector=addEnh(mt,'select');[['all','सभी सेक्टर'],['Index','Index'],['Banking','Banking'],['Financials','Financials'],['IT','IT'],['Auto','Auto'],['Pharma','Pharma'],['FMCG','FMCG'],['Energy','Energy'],['Telecom','Telecom'],['Industrial','Industrial'],['Materials','Materials'],['Other','अन्य']].forEach(([v,n])=>addEnh(sector,'option',{value:v},n));
 const watchBtn=addEnh(mt,'button',{class:'chip'},'☆ Watchlist में जोड़ें'),session=addEnh(mt,'p',{class:'note'}),calc=addEnh(mt,'button',{class:'btn'},'🧮 Position Size कैलकुलेटर'),calcBox=addEnh(mt,'div',{class:'bk'});calcBox.hidden=true;
 const cash=addEnh(calcBox,'input',{type:'number',placeholder:'खाता राशि ₹'}),pct=addEnh(calcBox,'input',{type:'number',placeholder:'जोखिम %',value:'1'}),dist=addEnh(calcBox,'input',{type:'number',placeholder:'Stop दूरी'}),calcOut=addEnh(calcBox,'p',{class:'note'});addEnh(calcBox,'button',{class:'chip'},'गणना').onclick=()=>{const a=+cash.value,p=+pct.value,d=+dist.value;if(a<=0||p<=0||p>100||d<=0){calcOut.textContent='सही राशि, 0–100% जोखिम और stop दूरी भरें।';return}calcOut.textContent='अधिकतम जोखिम ₹'+(a*p/100).toFixed(2)+' · अनुमानित units '+(a*p/100/d).toFixed(4)+' (fees, tick/lot value शामिल नहीं)।'};calc.onclick=()=>calcBox.hidden=!calcBox.hidden;
 const sectorMap={'NSE:NIFTY':'Index','NSE:BANKNIFTY':'Index','BSE:SENSEX':'Index','NSE:RELIANCE':'Energy','NSE:TCS':'IT','NSE:INFY':'IT','NSE:WIPRO':'IT','NSE:HDFCBANK':'Banking','NSE:ICICIBANK':'Banking','NSE:SBIN':'Banking','NSE:AXISBANK':'Banking','NSE:KOTAKBANK':'Banking','NSE:TATAMOTORS':'Auto','NSE:MARUTI':'Auto','NSE:SUNPHARMA':'Pharma','NSE:ITC':'FMCG','NSE:HINDUNILVR':'FMCG','NSE:BHARTIARTL':'Telecom','NSE:LT':'Industrial','NSE:BAJFINANCE':'Financials','NSE:ASIANPAINT':'Materials'};
 const watch=()=>{try{return JSON.parse(store.get('gtn15_watchlist','[]'))}catch{return[]}},fxWatch=()=>{try{return JSON.parse(store.get('gtn15_forex_watchlist','[]'))}catch{return[]}};
 function renderWatchlists(){const box=$('india-watchlist-items');if(box){box.textContent='';watch().forEach(sym=>{const b=addEnh(box,'button',{class:'chip'},sym+' ×');b.onclick=()=>{mkSym.india=sym;mkChart('india');watchState()}});if(!watch().length)addEnh(box,'span',{class:'note'},'अभी कोई शेयर सेव नहीं है।')}
 const fb=$('forex-watchlist-items');if(fb){fb.textContent='';fxWatch().forEach(sym=>{const b=addEnh(fb,'button',{class:'chip'},sym+' ×');b.onclick=()=>{mkSym.forex=sym;mkChart('forex');fxWatchState()}});if(!fxWatch().length)addEnh(fb,'span',{class:'note'},'अभी कोई Forex पेयर सेव नहीं है।')}}
 function watchState(){watchBtn.textContent=watch().includes(mkSym.india)?'★ Watchlist में सेव':'☆ Watchlist में जोड़ें';renderWatchlists()}
 watchBtn.onclick=()=>{const a=watch();store.set('gtn15_watchlist',JSON.stringify(a.includes(mkSym.india)?a.filter(x=>x!==mkSym.india):[...a,mkSym.india]));watchState()};

 const mkBase=mkLoad;mkLoad=function(k){mkBase(k);if(k!=='india')return;const search=$('india-stock-search'),row=$('india-chips'),render=()=>{const q=search.value.toLowerCase(),s=sector.value,items=MK.india.list.filter(([sym,n])=>(!q||(sym+' '+n).toLowerCase().includes(q))&&(s==='all'||(s==='Other'?!sectorMap[sym]:sectorMap[sym]===s)));row.textContent='';if(!items.length){addEnh(row,'span',{class:'note'},'इस सेक्टर में चुनी हुई सूची का कोई शेयर नहीं मिला।')}items.forEach(([sym,n])=>{const b=addEnh(row,'button',{class:'chip'+(sym===mkSym.india?' on':'')},n);b.onclick=()=>{mkSym.india=sym;render();mkChart('india');watchState()}});$('india-stock-count').textContent='मिले '+items.length+' / '+MK.india.list.length+' चुने हुए शेयर/इंडेक्स';watchState()};search.oninput=render;sector.onchange=render;render()};
 $('india-ai-analysis').onclick=()=>{setQ('मैंने '+mkSym.india+' का चार्ट देखा है। Live candles/quotes AI को सीधे उपलब्ध नहीं हैं। कृपया मुझसे चार्ट का screenshot या OHLC डेटा संलग्न करने को कहें। उसके बाद timeframe, trend, support/resistance, volume, संभावित bullish/bearish scenarios, invalidation और risk समझाएँ। कोई current price या signal न गढ़ें।');go('chat')};
 $('forex-ai-analysis').onclick=()=>{setQ('मैंने '+mkSym.forex+' Forex चार्ट देखा है। Live candles/quotes AI को सीधे उपलब्ध नहीं हैं। कृपया मुझसे चार्ट का screenshot या OHLC डेटा संलग्न करने को कहें। उसके बाद timeframe, trend, support/resistance, volatility, risk/reward और invalidation समझाएँ। कोई current rate या trading signal न गढ़ें।');go('chat')};
 const forexBox=addEnh($('forex').querySelector('.mk'),'div',{class:'enhbox'}); const fxWatchBtn=addEnh(forexBox,'button',{class:'chip'},'☆ चुना Forex पेयर Watchlist में जोड़ें');
 function fxWatchState(){fxWatchBtn.textContent=fxWatch().includes(mkSym.forex)?'★ Forex Watchlist में सेव':'☆ चुना Forex पेयर Watchlist में जोड़ें';renderWatchlists()}
 fxWatchBtn.onclick=()=>{const a=fxWatch();store.set('gtn15_forex_watchlist',JSON.stringify(a.includes(mkSym.forex)?a.filter(x=>x!==mkSym.forex):[...a,mkSym.forex]));fxWatchState()};addEnh(forexBox,'p',{class:'note'},'प्रमुख पेयर: EUR/USD · GBP/USD · USD/JPY · USD/INR · XAU/USD। Forex session समय DST/broker के अनुसार बदलता है।');
 const sessionHead=addEnh(forexBox,'h3',{},'🌍 Forex ट्रेडिंग सेशन (भारतीय समय)');
 addEnh(forexBox,'p',{class:'note'},'सामान्य weekday बाजार घंटे; DST के कारण मौसम के अनुसार समय बदलता है। Broker/holiday schedule अलग हो सकता है। ये indicative hours हैं, live market status नहीं।');
 const sessionGrid=addEnh(forexBox,'div',{class:'session-grid'});
 const forexSessions=[['Sydney','सुबह 3:30–दोपहर 12:30 (AEDT)\nसुबह 4:30–दोपहर 1:30 (AEST)','ऑस्ट्रेलिया'],['Tokyo','सुबह 5:30–दोपहर 2:30 (JST)','जापान · DST नहीं'],['London','दोपहर 12:30–रात 9:30 (BST)\nदोपहर 1:30–रात 10:30 (GMT)','यूरोप'],['New York','शाम 5:30–रात 2:30 (EDT)\nशाम 6:30–सुबह 3:30 (EST)','अमेरिका']];
 forexSessions.forEach(([name,hours,region])=>{const card=addEnh(sessionGrid,'div',{class:'bk'});addEnh(card,'b',{},name);addEnh(card,'p',{style:'white-space:pre-line;margin:5px 0'},hours);addEnh(card,'span',{class:'note'},region)});
 addEnh(forexBox,'p',{class:'note'},'मुख्य overlap: London–New York में अक्सर liquidity अधिक रहती है। रविवार/शुक्रवार के छोटे सत्र, छुट्टियाँ और broker maintenance अलग हो सकते हैं।');
 addEnh(forexBox,'h3',{},'💱 प्रमुख Forex पेयर तुलना');
 const pairGrid=addEnh(forexBox,'div',{class:'pair-grid'});
 [['EUR/USD','Euro बनाम US Dollar','सबसे अधिक ट्रेड होने वाले प्रमुख पेयरों में; यूरोप/अमेरिका समाचार पर ध्यान दें।'],['GBP/USD','British Pound बनाम US Dollar','अक्सर तेज़ उतार-चढ़ाव; UK और US डेटा दोनों महत्वपूर्ण।'],['USD/JPY','US Dollar बनाम Japanese Yen','Bank of Japan, US yields और risk sentiment असर डाल सकते हैं।'],['USD/INR','US Dollar बनाम Indian Rupee','RBI नीति, आयात/निर्यात और भारतीय बाजार समय पर ध्यान दें।'],['AUD/USD','Australian Dollar बनाम US Dollar','कमोडिटी और चीन/ऑस्ट्रेलिया आर्थिक खबरें असर डाल सकती हैं।'],['XAU/USD','Gold बनाम US Dollar (Forex/CFD symbol)','यह currency pair नहीं, सोने का quoted instrument है; broker contract अलग हो सकता है।']].forEach(([pair,desc,detail])=>{const card=addEnh(pairGrid,'div',{class:'bk'});addEnh(card,'b',{},pair);addEnh(card,'p',{class:'note'},desc);addEnh(card,'p',{},detail)});
const rr=addEnh(forexBox,'button',{class:'chip'},'🧮 Risk / Reward कैलकुलेटर'),rrbox=addEnh(forexBox,'div',{class:'bk'});rrbox.hidden=true;const en=addEnh(rrbox,'input',{type:'number',placeholder:'Entry'}),sl=addEnh(rrbox,'input',{type:'number',placeholder:'Stop Loss'}),tp=addEnh(rrbox,'input',{type:'number',placeholder:'Target'}),rrout=addEnh(rrbox,'p',{class:'note'});addEnh(rrbox,'button',{class:'chip'},'गणना').onclick=()=>{const r=Math.abs(+en.value- +sl.value),w=Math.abs(+tp.value- +en.value);rrout.textContent=r>0&&w>0?'Risk : Reward = 1 : '+(w/r).toFixed(2):'Entry, Stop और Target भरें।'};rr.onclick=()=>rrbox.hidden=!rrbox.hidden;
 // Custom prompt tools.
 const custom=addEnh($('tools').querySelector('.panel'),'div',{class:'bk'});addEnh(custom,'b',{},'मेरा कस्टम टूल');const cn=addEnh(custom,'input',{type:'text',placeholder:'टूल का नाम',maxlength:'50'}),cp=addEnh(custom,'textarea',{rows:'2',placeholder:'टूल का निर्देश',maxlength:'1200',style:'width:100%;margin:6px 0'}),cl=addEnh(custom,'div',{class:'chips'});function renderCustom(){cl.textContent='';let a=[];try{a=JSON.parse(store.get('gtn15_custom_tools','[]'))}catch{}a.forEach((x,i)=>{addEnh(cl,'button',{class:'chip'},'▶ '+x.name).onclick=()=>{setQ(x.prompt);go('chat')};addEnh(cl,'button',{class:'chip'},'हटाएँ').onclick=()=>{a.splice(i,1);store.set('gtn15_custom_tools',JSON.stringify(a));renderCustom()}})}addEnh(custom,'button',{class:'btn'},'＋ टूल सेव करें').onclick=()=>{if(!cn.value.trim()||!cp.value.trim())return;let a=[];try{a=JSON.parse(store.get('gtn15_custom_tools','[]'))}catch{}a.unshift({name:cn.value.trim(),prompt:cp.value.trim()});store.set('gtn15_custom_tools',JSON.stringify(a.slice(0,30)));cn.value='';cp.value='';renderCustom()};renderCustom();
 // Follow-up chips and copy buttons for code blocks.
 const actsBase=addActs;addActs=function(out,text,answer){actsBase(out,text,answer)};
 const mdBase=mdInto;mdInto=function(el,src){mdBase(el,src);el.querySelectorAll('pre').forEach(pre=>{if(pre.querySelector('.code-copy'))return;addEnh(pre,'button',{class:'chip code-copy'},'📋 Copy').onclick=async e=>{e.target.textContent=await copyText(pre.querySelector('code')?.textContent||pre.textContent)?'✓ कॉपी':'कॉपी नहीं हुआ'}})};
 const initial=store.get('gtn15_start_screen','home');if(curScreen==='home'&&initial!=='home'&&$(initial)){curScreen=initial;try{history.replaceState({s:curScreen},'')}catch{}}
 $('screenRead').title='यह सुविधा केवल समर्थित browser में चलती है। Android WebView/कई मोबाइल browser live screen capture नहीं देते; screenshot अपलोड करें।';
 
})();

const NEWS_CATS=[['india','भारत'],['business','बिज़नेस'],['markets','इंडियन मार्केट'],['forex','Forex + Indian Market'],['events','आज की मीटिंग / स्पीच'],['world','दुनिया'],['technology','टेक'],['rajasthan','राजस्थान / जयपुर']];
let newsCategory=store.get('gtn15_news_category','india'),newsTimeFilter=store.get('gtn15_news_time','all'),newsItems=[],newsShowSaved=false;
const newsBookmarks=()=>{try{return JSON.parse(store.get('gtn15_news_bookmarks','[]'))||[]}catch{return[]}};
const newsRelative=value=>{const t=Date.parse(value||'');if(!Number.isFinite(t))return 'समय उपलब्ध नहीं';const mins=Math.max(0,Math.floor((Date.now()-t)/60000));if(mins<1)return 'अभी';if(mins<60)return mins+' मिनट पहले';const hrs=Math.floor(mins/60);if(hrs<24)return hrs+' घंटे पहले';const days=Math.floor(hrs/24);return days<7?days+' दिन पहले':new Date(t).toLocaleString('hi-IN')};
function renderNews(items,updatedAt,stale){
 const box=$('newsList');box.textContent='';const now=Date.now(),cutoff=newsTimeFilter==='24h'?now-86400000:newsTimeFilter==='7d'?now-7*86400000:0,saved=new Set(newsBookmarks().map(x=>x.url));
 const visible=(items||[]).filter(x=>{const t=Date.parse(x.published||'');return (!cutoff||(Number.isFinite(t)&&t>=cutoff))&&(!newsShowSaved||saved.has(x.url))});
 $('newsUpdated').textContent='आख़िरी अपडेट: '+(updatedAt?new Date(updatedAt).toLocaleString('hi-IN'):new Date().toLocaleString('hi-IN'))+' · Google News RSS'+(stale?' · कैश की खबरें दिख रही हैं':'');
 visible.forEach(x=>{
  const card=document.createElement('article');card.className='bk';
  const source=document.createElement('span');source.className='chip';source.style.cssText='display:inline-flex;min-height:28px;padding:3px 10px;font-size:12px;margin-bottom:7px';source.textContent=x.source||'समाचार प्रकाशक';
  const link=document.createElement('a');link.href=x.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=x.title;link.style.cssText='display:block;font-weight:700;color:var(--rose);text-decoration:none;line-height:1.45';
  const meta=document.createElement('p');meta.className='note';meta.textContent=newsRelative(x.published)+' · '+(x.published?new Date(x.published).toLocaleString('hi-IN'):'प्रकाशन समय उपलब्ध नहीं');
  const desc=document.createElement('p');desc.textContent=x.description||'';
  const actions=document.createElement('div');actions.className='bkb';
  const open=document.createElement('a');open.className='chip';open.href=x.url;open.target='_blank';open.rel='noopener noreferrer';open.textContent='मूल खबर खोलें';
  const summary=document.createElement('button');summary.className='chip';summary.textContent='✨ AI हिंदी सारांश';summary.onclick=()=>{setQ('इस समाचार का आसान हिंदी में सारांश दो। मुख्य तथ्य, क्या हुआ, किसे असर हो सकता है, और बाजार/आम लोगों पर संभावित असर अलग-अलग समझाओ। तथ्य और अनुमान अलग रखना; यदि खबर में आज की बाजार तेजी/गिरावट, मीटिंग या स्पीच हो तो समय और स्रोत के साथ बताना। शीर्षक: '+(x.title||'')+'। विवरण: '+(x.description||'')+'। प्रकाशक: '+(x.source||'')+'। प्रकाशन: '+(x.published||'')+'। स्रोत लिंक: '+(x.url||''));go('chat');$('q').focus()};
  const save=document.createElement('button');save.className='chip';save.textContent=saved.has(x.url)?'★ सेव है':'☆ सेव करें';save.onclick=()=>{let all=newsBookmarks();if(all.some(v=>v.url===x.url))all=all.filter(v=>v.url!==x.url);else all.unshift({url:x.url,title:x.title,source:x.source,published:x.published});store.set('gtn15_news_bookmarks',JSON.stringify(all.slice(0,150)));renderNews(newsItems,updatedAt,stale)};
  actions.append(open,summary,save);card.append(source,link,meta,desc,actions);box.appendChild(card);
 });
 if(!visible.length){const msg=document.createElement('p');msg.className='note';msg.textContent=newsShowSaved?'अभी कोई सेव की हुई खबर इस फ़िल्टर में नहीं है।':newsTimeFilter==='all'?'इस श्रेणी में खबरें नहीं मिलीं। रीफ़्रेश करें या दूसरी श्रेणी चुनें।':'इस समय अवधि में तारीख सहित खबरें नहीं मिलीं।';box.appendChild(msg)}
 if(stale||!visible.length){const retry=document.createElement('button');retry.className='chip';retry.textContent='↻ दोबारा कोशिश करें';retry.onclick=()=>loadNews(true);box.appendChild(retry)}
}
async function loadNews(force){
 const box=$('newsList');if(!box)return;
 const cat=$('newsCategory'),time=$('newsTimeFilter'),chips=$('newsTopicChips');
 if(cat&&!cat.dataset.ready){NEWS_CATS.forEach(([v,n])=>{const o=document.createElement('option');o.value=v;o.textContent=n;cat.appendChild(o)});cat.value=newsCategory;cat.onchange=()=>{newsCategory=cat.value;store.set('gtn15_news_category',newsCategory);newsShowSaved=false;$('newsSavedToggle').classList.remove('on');loadNews()};cat.dataset.ready='1'}
 if(time&&!time.dataset.ready){time.value=newsTimeFilter;time.onchange=()=>{newsTimeFilter=time.value;store.set('gtn15_news_time',newsTimeFilter);renderNews(newsItems,store.get('gtn15_news_updated_'+newsCategory,''),false)};time.dataset.ready='1'}
 if(chips&&!chips.dataset.ready){NEWS_CATS.forEach(([v,n])=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=n;b.onclick=()=>{newsCategory=v;store.set('gtn15_news_category',v);cat.value=v;newsShowSaved=false;$('newsSavedToggle').classList.remove('on');chips.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));loadNews()};chips.appendChild(b)});chips.dataset.ready='1'}
 if(chips)chips.querySelectorAll('.chip').forEach(b=>b.classList.toggle('on',b.textContent===NEWS_CATS.find(x=>x[0]===newsCategory)?.[1]));
 const cacheKey='gtn15_news_cache_'+newsCategory;let cached=null;try{cached=JSON.parse(store.get(cacheKey,'null'))}catch{}
 if(cached&&Array.isArray(cached.items)&&!force){newsItems=cached.items;renderNews(newsItems,cached.updatedAt,true)}
 if(!cached||force)box.textContent='ताज़ा खबरें लाई जा रही हैं…';
 try{
  const r=await fetch(wurl()+'/api/news?category='+encodeURIComponent(newsCategory)+(force?'&refresh='+Date.now():''),{cache:force?'reload':'default'});
  if(!r.ok)throw Error('खबरें अभी नहीं मिलीं (HTTP '+r.status+')');
  const d=await r.json();newsItems=Array.isArray(d.items)?d.items:[];
  const updated=d.updatedAt||new Date().toISOString();store.set(cacheKey,JSON.stringify({items:newsItems,updatedAt:updated}));store.set('gtn15_news_updated_'+newsCategory,updated);
  renderNews(newsItems,updated,false);
 }catch(e){
  if(cached&&Array.isArray(cached.items)){newsItems=cached.items;renderNews(newsItems,cached.updatedAt,true)}
  else{box.textContent='खबरें लोड नहीं हुईं: '+e.message+' · इंटरनेट जाँचें।';const retry=document.createElement('button');retry.className='chip';retry.textContent='↻ दोबारा कोशिश करें';retry.onclick=()=>loadNews(true);box.appendChild(retry)}
 }
}
$('newsRefresh').onclick=()=>loadNews(true);
$('newsSavedToggle').onclick=()=>{newsShowSaved=!newsShowSaved;$('newsSavedToggle').classList.toggle('on',newsShowSaved);renderNews(newsItems,store.get('gtn15_news_updated_'+newsCategory,''),false)};

;(()=>{const load=()=>{if(document.querySelector('script[data-daily-hub]'))return;const s=document.createElement('script');s.src='./daily-hub.js?v=hub-v1';s.defer=true;s.dataset.dailyHub='1';document.head.appendChild(s)};if('requestIdleCallback' in window)requestIdleCallback(load,{timeout:1800});else setTimeout(load,350)})();

/* Dedicated Hindi market news: Indian equities and Forex, separate from general news. */
let marketNewsCategory=store.get('gtn15_market_news_category','sharemarket'),marketNewsItems=[],marketNewsTimer=null,marketNewsLoading=false,marketNewsTime=store.get('gtn15_market_news_time','all');
let marketNewsPeriod=store.get('gtn15_market_news_period','latest');
function indiaNewsDateOffset(days=0){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=Object.fromEntries(p.map(x=>[x.type,x.value]));return new Date(Date.UTC(+v.year,+v.month-1,+v.day+days,12)).toISOString().slice(0,10)}
function marketNewsDateRange(){if(marketNewsPeriod==='today')return {from:indiaNewsDateOffset(0),to:indiaNewsDateOffset(1)};if(marketNewsPeriod==='yesterday')return {from:indiaNewsDateOffset(-1),to:indiaNewsDateOffset(0)};if(marketNewsPeriod==='7d')return {from:indiaNewsDateOffset(-6),to:indiaNewsDateOffset(1)};return null}
function renderMarketNews(items,updatedAt,stale){
 const box=$('marketNewsList');if(!box)return;box.textContent='';
 const now=Date.now(),cutoff=marketNewsTime==='24h'?now-86400000:marketNewsTime==='7d'?now-7*86400000:0,saved=new Set(newsBookmarks().map(x=>x.url));
 const visible=(items||[]).filter(x=>{const t=Date.parse(x.published||'');return !cutoff||(Number.isFinite(t)&&t>=cutoff)});
 const periodLabel=marketNewsPeriod==='today'?'आज की खबरें':marketNewsPeriod==='yesterday'?'कल की खबरें':marketNewsPeriod==='7d'?'पिछले 7 दिन की खबरें':'ताज़ा खबरें';
 $('marketNewsUpdated').textContent=periodLabel+' · आख़िरी अपडेट: '+(updatedAt?new Date(updatedAt).toLocaleString('hi-IN'):'समय उपलब्ध नहीं')+' · हिंदी समाचार स्रोत'+(stale?' · पुरानी सेव खबरें':'')+' · '+(marketNewsCategory==='sharemarket'?'भारतीय शेयर बाज़ार':'Forex / विदेशी मुद्रा');
 visible.forEach(x=>{
  const card=document.createElement('article');card.className='bk';
  const source=document.createElement('span');source.className='chip';source.style.cssText='display:inline-flex;min-height:28px;padding:3px 10px;font-size:12px;margin-bottom:7px';source.textContent=x.source||'समाचार प्रकाशक';
  const title=document.createElement('a');title.href=x.url;title.target='_blank';title.rel='noopener noreferrer';title.textContent=x.title;title.style.cssText='display:block;font-weight:700;color:var(--rose);text-decoration:none;line-height:1.5';
  const meta=document.createElement('p');meta.className='note';meta.textContent=newsRelative(x.published)+' · '+(x.published?new Date(x.published).toLocaleString('hi-IN'):'प्रकाशन समय उपलब्ध नहीं');
  const desc=document.createElement('p');desc.textContent=x.description||'मूल खबर में पूरा विवरण पढ़ें।';
  const actions=document.createElement('div');actions.className='bkb';
  const open=document.createElement('a');open.className='chip';open.href=x.url;open.target='_blank';open.rel='noopener noreferrer';open.textContent='मूल खबर खोलें';
  const summary=document.createElement('button');summary.className='chip';summary.textContent='✨ हिंदी में समझाएँ';summary.onclick=()=>{setQ('इस '+(marketNewsCategory==='sharemarket'?'भारतीय शेयर बाज़ार':'Forex / विदेशी मुद्रा')+' समाचार को सरल हिंदी में समझाओ। मुख्य तथ्य, प्रभावित शेयर/मुद्रा, संभावित असर और जोखिम बताओ। खबर में जो तथ्य हैं और जो अनुमान हैं उन्हें अलग रखना। शीर्षक: '+(x.title||'')+'। विवरण: '+(x.description||'')+'। प्रकाशक: '+(x.source||'')+'। प्रकाशन समय: '+(x.published||'')+'। स्रोत: '+(x.url||''));go('chat');$('q').focus()};
  const save=document.createElement('button');save.className='chip';save.textContent=saved.has(x.url)?'★ सेव है':'☆ सेव करें';save.onclick=()=>{let all=newsBookmarks();if(all.some(v=>v.url===x.url))all=all.filter(v=>v.url!==x.url);else all.unshift({url:x.url,title:x.title,source:x.source,published:x.published});store.set('gtn15_news_bookmarks',JSON.stringify(all.slice(0,150)));renderMarketNews(marketNewsItems,updatedAt,stale)};
  actions.append(open,summary,save);card.append(source,title,meta,desc,actions);box.appendChild(card);
 });
 if(!visible.length){const msg=document.createElement('p');msg.className='note';msg.textContent=marketNewsTime==='all'?'इस बाजार श्रेणी में अभी खबरें नहीं मिलीं। ↻ दबाकर फिर कोशिश करें।':'चुनी हुई अवधि में खबरें नहीं मिलीं। अवधि बदलें या फिर कोशिश करें।';box.appendChild(msg)}
 if(stale||!visible.length){const retry=document.createElement('button');retry.className='chip';retry.textContent='↻ अभी फिर से खबरें लाएँ';retry.onclick=()=>loadMarketNews(true);box.appendChild(retry)}
}
async function loadMarketNews(force=false){
 const box=$('marketNewsList');if(!box||marketNewsLoading)return;marketNewsLoading=true;
 const tabs=$('marketNewsTabs');if(tabs)tabs.querySelectorAll('[data-market-news]').forEach(b=>b.classList.toggle('on',b.dataset.marketNews===marketNewsCategory));
 const time=$('marketNewsTime');if(time&&!time.dataset.ready){time.value=marketNewsTime;time.onchange=()=>{marketNewsTime=time.value;store.set('gtn15_market_news_time',marketNewsTime);renderMarketNews(marketNewsItems,store.get('gtn15_market_news_updated_'+marketNewsCategory,''),false)};time.dataset.ready='1'}
 const period=$('marketNewsPeriod');if(period){period.value=marketNewsPeriod;if(!period.dataset.ready){period.onchange=()=>{marketNewsPeriod=period.value;store.set('gtn15_market_news_period',marketNewsPeriod);marketNewsTime='all';store.set('gtn15_market_news_time','all');const time=$('marketNewsTime');if(time)time.value='all';loadMarketNews(true)};period.dataset.ready='1'}}
 const cacheKey='gtn15_market_news_cache_'+marketNewsCategory+'_'+marketNewsPeriod;let cached=null;try{cached=JSON.parse(store.get(cacheKey,'null'))}catch{}
 if(cached&&Array.isArray(cached.items)&&!force){marketNewsItems=cached.items;renderMarketNews(marketNewsItems,cached.updatedAt,true)}
 if(!cached||force)box.textContent='ताज़ा हिंदी बाजार खबरें लाई जा रही हैं…';
 try{
  const range=marketNewsDateRange();const dateParams=range?'&from='+encodeURIComponent(range.from)+'&to='+encodeURIComponent(range.to):'';
   const r=await fetch(wurl()+'/api/news?category='+encodeURIComponent(marketNewsCategory)+dateParams+(force?'&refresh='+Date.now():''),{cache:force?'no-store':'default'});
  if(!r.ok)throw Error('खबरें अभी नहीं मिलीं (HTTP '+r.status+')');
  const d=await r.json();marketNewsItems=Array.isArray(d.items)?d.items:[];
  const updated=d.updatedAt||new Date().toISOString();store.set(cacheKey,JSON.stringify({items:marketNewsItems,updatedAt:updated}));store.set('gtn15_market_news_updated_'+marketNewsCategory,updated);
  renderMarketNews(marketNewsItems,updated,false);
 }catch(e){
  if(cached&&Array.isArray(cached.items)){marketNewsItems=cached.items;renderMarketNews(marketNewsItems,cached.updatedAt,true)}
  else{box.textContent='बाजार खबरें लोड नहीं हुईं: '+e.message+' · इंटरनेट जाँचें।';const retry=document.createElement('button');retry.className='chip';retry.textContent='↻ दोबारा कोशिश करें';retry.onclick=()=>loadMarketNews(true);box.appendChild(retry)}
 }finally{marketNewsLoading=false}
}
function startMarketNewsAutoRefresh(){stopMarketNewsAutoRefresh();marketNewsTimer=setInterval(()=>{if(document.visibilityState==='visible'&&curScreen==='marketNews')loadMarketNews(true)},60000)}
function stopMarketNewsAutoRefresh(){if(marketNewsTimer){clearInterval(marketNewsTimer);marketNewsTimer=null}}
$('marketNewsTabs').querySelectorAll('[data-market-news]').forEach(b=>b.onclick=()=>{marketNewsCategory=b.dataset.marketNews;store.set('gtn15_market_news_category',marketNewsCategory);marketNewsItems=[];loadMarketNews(true)});
$('marketNewsRefresh').onclick=()=>loadMarketNews(true);
