(()=>{'use strict';
const $=id=>document.getElementById(id);
const canvas=$('proChartCanvas');if(!canvas)return;
const ctx=canvas.getContext('2d');if(!ctx)return;
const symbol=$('proSymbol'),tf=$('proTf'),modeBtn=$('proMode'),smaBtn=$('proSma'),zin=$('proZoomIn'),zout=$('proZoomOut');
const title=$('proTitle'),badge=$('proBadge'),hover=$('proHover');
const bases={'NIFTY 50':24350,'BANKNIFTY':52100,'RELIANCE':1295,'TCS':4180,'HDFCBANK':1765,'EUR/USD':1.084,'USD/INR':84.45};
let mode='candle',showSma=true,visible=45,candles=[],hoverIdx=-1,pointers=new Map(),pinchStart=0,pinchCount=45;
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296}}
function makeData(sym,frame,count=140){const start=bases[sym]||1000,vol=frame==='5m'?.0015:frame==='15m'?.0025:frame==='1h'?.0045:.008,seed=Array.from(sym).reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261)^(frame==='5m'?5:frame==='15m'?15:frame==='1h'?60:1440),r=rng(seed),out=[];let prev=start;for(let i=0;i<count;i++){const wave=Math.sin(i*.22)*start*vol*1.4,noise=(r()-.49)*start*vol*2.2,open=prev,close=Math.max(.0001,open+wave+noise),high=Math.max(open,close)+Math.abs(noise)*.65,low=Math.max(.0001,Math.min(open,close)-Math.abs(noise)*.65);out.push({idx:i+1,open,high,low,close});prev=close}return out}
function sma(d,n=10){return d.map((_,i)=>i<n-1?null:d.slice(i-n+1,i+1).reduce((a,x)=>a+x.close,0)/n)}
function fmt(n,s){return s.includes('/')?Number(n).toFixed(4):Number(n).toFixed(2)}
function draw(){const sym=symbol.value,slice=candles.slice(-visible),s=sma(candles).slice(-visible),w=900,h=380,p={top:24,right:76,bottom:30,left:14},pw=w-p.left-p.right,ph=h-p.top-p.bottom;ctx.clearRect(0,0,w,h);let lo=Infinity,hi=-Infinity;slice.forEach((c,i)=>{lo=Math.min(lo,c.low);hi=Math.max(hi,c.high);if(showSma&&s[i]!=null){lo=Math.min(lo,s[i]);hi=Math.max(hi,s[i])}});if(!isFinite(lo)||!isFinite(hi)||hi===lo){lo=0;hi=100}const span=hi-lo||1,y=v=>p.top+ph-(v-lo)/span*ph,step=pw/Math.max(1,slice.length);
ctx.strokeStyle='#1e293b';ctx.lineWidth=1;ctx.fillStyle='#94a3b8';ctx.font='11px sans-serif';for(let g=0;g<=4;g++){const v=lo+span*g/4,yy=y(v);ctx.beginPath();ctx.moveTo(p.left,yy);ctx.lineTo(w-p.right,yy);ctx.stroke();ctx.fillText(fmt(v,sym),w-p.right+6,yy+4)}
if(mode==='line'){ctx.strokeStyle='#38bdf8';ctx.lineWidth=2;ctx.beginPath();slice.forEach((c,i)=>{const x=p.left+i*step+step/2,yy=y(c.close);i?ctx.lineTo(x,yy):ctx.moveTo(x,yy)});ctx.stroke()}else{slice.forEach((c,i)=>{const x=p.left+i*step+step/2,col=c.close>=c.open?'#22c55e':'#ef4444';ctx.strokeStyle=col;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y(c.high));ctx.lineTo(x,y(c.low));ctx.stroke();const yo=y(c.open),yc=y(c.close);ctx.fillStyle=col;ctx.fillRect(x-Math.max(2,Math.min(12,step*.65))/2,Math.min(yo,yc),Math.max(2,Math.min(12,step*.65)),Math.max(2,Math.abs(yc-yo)))})}
if(showSma){ctx.strokeStyle='#facc15';ctx.lineWidth=1.6;ctx.beginPath();let started=false;s.forEach((v,i)=>{if(v==null)return;const x=p.left+i*step+step/2;started?ctx.lineTo(x,y(v)):ctx.moveTo(x,y(v));started=true});ctx.stroke()}
if(hoverIdx>=0&&hoverIdx<slice.length){const c=slice[hoverIdx],x=p.left+hoverIdx*step+step/2;ctx.strokeStyle='rgba(255,255,255,.45)';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(x,p.top);ctx.lineTo(x,p.top+ph);ctx.stroke();ctx.setLineDash([]);hover.textContent='#'+c.idx+' | O: '+fmt(c.open,sym)+' | H: '+fmt(c.high,sym)+' | L: '+fmt(c.low,sym)+' | C: '+fmt(c.close,sym)}else hover.textContent='चार्ट पर उंगली/माउस ले जाएँ—डेमो OHLC विवरण यहाँ दिखेगा।';
const last=slice[slice.length-1];title.textContent=sym+' ('+tf.value+') — In-App Demo';badge.textContent=last?'DEMO close: '+fmt(last.close,sym):'DEMO DATA';}
function refresh(){candles=makeData(symbol.value,tf.value);hoverIdx=-1;draw()}
function pointerAt(e){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/Math.max(1,r.width),left=14,pw=canvas.width-left-76,step=pw/Math.max(1,Math.min(visible,candles.length)),idx=Math.floor((x-left)/step);hoverIdx=idx>=0&&idx<Math.min(visible,candles.length)?idx:-1;draw()}
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const a=[...pointers.values()];pinchStart=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);pinchCount=visible}});
canvas.addEventListener('pointermove',e=>{if(pointers.has(e.pointerId)){pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const a=[...pointers.values()],dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinchStart>0){visible=Math.max(20,Math.min(130,Math.round(pinchCount*pinchStart/Math.max(1,dist))));draw()}return}}pointerAt(e)});
function clearPointer(e){pointers.delete(e.pointerId);if(pointers.size<2)pinchStart=0}
canvas.addEventListener('pointerup',clearPointer);canvas.addEventListener('pointercancel',clearPointer);canvas.addEventListener('pointerleave',e=>{if(!pointers.has(e.pointerId)){hoverIdx=-1;draw()}});
symbol.addEventListener('change',refresh);tf.addEventListener('change',refresh);
modeBtn.addEventListener('click',()=>{mode=mode==='candle'?'line':'candle';modeBtn.textContent=mode==='candle'?'Candle / Line':'Line / Candle';draw()});
smaBtn.addEventListener('click',()=>{showSma=!showSma;smaBtn.textContent=showSma?'SMA (10) ✓':'SMA (10)';draw()});
zin.addEventListener('click',()=>{visible=Math.max(20,visible-10);draw()});zout.addEventListener('click',()=>{visible=Math.min(130,visible+10);draw()});
refresh();
})();