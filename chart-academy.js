(()=>{'use strict';
const $=id=>document.getElementById(id);
const P=[
['Doji','कैंडलस्टिक','ओपन और क्लोज लगभग बराबर होने से खरीदार-विक्रेता में अस्थायी संतुलन बनता है।','छोटी बॉडी और ऊपर-नीचे विक देखें; अकेला Doji रिवर्सल नहीं बताता।','अगली कैंडल, वॉल्यूम और सपोर्ट/रेज़िस्टेंस से पुष्टि लें।','तेज़ तेजी के बाद Doji बने और अगली कैंडल उसका लो तोड़े तो कमजोरी की पुष्टि मिल सकती है।'],
['Hammer','कैंडलस्टिक','गिरावट में भाव नीचे गया, लेकिन खरीदारों ने क्लोज तक ऊपर खींचा।','डाउनट्रेंड के बाद छोटी बॉडी और लंबी निचली विक देखें।','अगली कैंडल का हाई टूटे और वॉल्यूम मिले तभी पुष्टि मानें।','भाव 520 से 480 गिरा; सपोर्ट पर Hammer बना और अगला क्लोज 494 आया।'],
['Inverted Hammer','कैंडलस्टिक','गिरावट में खरीदारों ने ऊपर धक्का दिया, पर क्लोज तक कुछ लाभ वापस हुआ।','डाउनट्रेंड के बाद छोटी बॉडी और लंबी ऊपरी विक देखें।','अगली कैंडल का हाई पार होना और वॉल्यूम पुष्टि दे सकते हैं।','सपोर्ट के पास लंबी ऊपरी विक बनी और अगले सत्र में हाई टूटा।'],
['Shooting Star','कैंडलस्टिक','ऊपर खरीदार भाव बढ़ा पाए, पर विक्रेताओं ने क्लोज तक कीमत नीचे लौटा दी।','अपट्रेंड/रेज़िस्टेंस पर छोटी बॉडी और लंबी ऊपरी विक।','अगली कैंडल का लो टूटना देखें; केवल आकार देखकर शॉर्ट न करें।','भाव 900 से 980 चढ़ा; रेज़िस्टेंस पर स्टार बना और अगली कैंडल 965 से नीचे बंद हुई।'],
['Hanging Man','कैंडलस्टिक','अपट्रेंड में सत्र के दौरान तेज बिकवाली आई, भले ही कीमत कुछ संभली।','Hammer जैसा आकार, लेकिन पहले अपट्रेंड होना जरूरी है।','अगली कैंडल का लो टूटने और वॉल्यूम से पुष्टि लें।','लगातार तेजी के बाद ऊँचाई पर लंबी निचली विक बनी; अगले सत्र में लो टूटा।'],
['Bullish Engulfing','कैंडलस्टिक','दूसरी बुलिश बॉडी पिछली बेयरिश बॉडी को ढकती है—खरीदारों का दबाव बढ़ा।','डाउनट्रेंड/सपोर्ट पर दो कैंडल की बॉडी तुलना करें।','पैटर्न हाई के ऊपर क्लोज और वॉल्यूम देखें।','पहली कैंडल 105 से 100 गिरी; अगली 99 पर खुली और 108 पर बंद हुई।'],
['Bearish Engulfing','कैंडलस्टिक','दूसरी बेयरिश बॉडी पिछली बुलिश बॉडी को ढकती है—बिक्री का दबाव बढ़ा।','अपट्रेंड/रेज़िस्टेंस पर दो कैंडल की बॉडी देखें।','पैटर्न लो के नीचे क्लोज और वॉल्यूम की पुष्टि लें।','पहली कैंडल 100 से 105 चढ़ी; अगली 106 पर खुलकर 98 पर बंद हुई।'],
['Piercing Line','कैंडलस्टिक','गिरावट के बाद दूसरी कैंडल पिछली लाल बॉडी के मध्य से ऊपर बंद होती है।','दो कैंडल; दूसरी का क्लोज पहली लाल बॉडी के 50% से ऊपर।','अगली कैंडल और सपोर्ट की पुष्टि देखें।','पहली कैंडल 110 से 100 गिरी; दूसरी नीचे खुली और 106 पर बंद हुई।'],
['Dark Cloud Cover','कैंडलस्टिक','तेजी के बाद दूसरी कैंडल पिछली हरी बॉडी के मध्य से नीचे बंद होती है।','दो कैंडल; दूसरी का क्लोज पहली बुलिश बॉडी के 50% से नीचे।','अगले सत्र में लो टूटे तो संकेत मजबूत हो सकता है।','पहली कैंडल 100 से 110 चढ़ी; दूसरी ऊपर खुली और 104 पर बंद हुई।'],
['Morning Star','कैंडलस्टिक','गिरावट के बाद छोटी अनिश्चितता और फिर खरीदारों की मजबूत वापसी दिखती है।','लंबी बेयरिश, छोटी बॉडी, फिर लंबी बुलिश कैंडल।','तीसरी कैंडल का क्लोज और सपोर्ट/वॉल्यूम देखें।','भाव 120 से 108 गिरा, छोटी कैंडल बनी, फिर 116 पर मजबूत क्लोज आया।'],
['Evening Star','कैंडलस्टिक','तेजी के बाद ठहराव और फिर विक्रेताओं की मजबूत वापसी दिखती है।','लंबी बुलिश, छोटी बॉडी, फिर लंबी बेयरिश कैंडल।','तीसरी कैंडल के क्लोज और रेज़िस्टेंस की पुष्टि लें।','भाव 90 से 102 चढ़ा, छोटी कैंडल बनी, फिर 94 पर क्लोज आया।'],
['Three White Soldiers','कैंडलस्टिक','लगातार तीन मजबूत बुलिश क्लोज खरीदारों की निरंतरता दिखाते हैं।','तीन लंबी बुलिश बॉडी और क्रमशः ऊँचे क्लोज देखें।','बहुत दूर भागे भाव का पीछा न करें; पुलबैक/वॉल्यूम देखें।','तीन सत्र 201, 207, 214 पर बंद हुए और हर सत्र में खरीदार हावी रहे।'],
['Three Black Crows','कैंडलस्टिक','लगातार तीन मजबूत बेयरिश क्लोज विक्रेताओं की निरंतरता दिखाते हैं।','तीन लंबी लाल बॉडी और क्रमशः नीचे क्लोज।','अत्यधिक गिरावट के बाद देर से एंट्री से बचें; रिटेस्ट देखें।','तीन सत्र 310, 302, 294 पर बंद हुए और हर सत्र में बिकवाली रही।'],
['Marubozu','कैंडलस्टिक','एक पक्ष ने लगभग पूरे सत्र नियंत्रण रखा; ओपन/क्लोज के पास विक कम।','लंबी बॉडी और बहुत छोटी या न के बराबर विक।','ट्रेंड और वॉल्यूम के साथ पढ़ें; अकेले इसे reversal न समझें।','बुलिश Marubozu 250 पर खुलकर 268 पर बंद हुई, विक छोटी रही।'],
['Spinning Top','कैंडलस्टिक','छोटी बॉडी और दोनों ओर विक बताती हैं कि दोनों पक्ष सक्रिय थे।','छोटी बॉडी, दोनों ओर अपेक्षाकृत लंबी विक।','अगले ब्रेकआउट और बड़े टाइमफ्रेम का इंतज़ार करें।','भाव 400–410 के बीच घूमकर 405 पर बंद हुआ; दिशा अगली कैंडल बताएगी।'],
['Double Top','चार्ट पैटर्न','एक रेज़िस्टेंस क्षेत्र पर दो बार भाव रुकना मांग कमजोर होने का संकेत हो सकता है।','दो मिलते-जुलते स्विंग हाई और बीच में neckline/pullback।','Neckline के नीचे क्लोज/रिटेस्ट की पुष्टि के बिना पैटर्न अधूरा।','कीमत 500 और 498 पर रुकी; बीच का सपोर्ट 470 था—470 टूटने पर पुष्टि।'],
['Double Bottom','चार्ट पैटर्न','एक सपोर्ट क्षेत्र पर दो बार गिरावट रुकना बिक्री कमजोर होने का संकेत हो सकता है।','दो मिलते-जुलते स्विंग लो और बीच में neckline उछाल।','Neckline के ऊपर क्लोज और रिटेस्ट की पुष्टि लें।','कीमत 420 और 422 पर संभली; बीच का स्तर 450 था—450 पार होना पुष्टि।'],
['Head and Shoulders','चार्ट पैटर्न','ऊँचा head और दो lower shoulders के बाद neckline टूटे तो reversal संभव।','बायाँ कंधा, ऊँचा सिर, दायाँ कंधा और neckline पहचानें।','Neckline के नीचे क्लोज और retest देखें; लक्ष्य गारंटी नहीं।','कंधे 120/118, सिर 132, neckline 110; 110 के नीचे क्लोज से पुष्टि।'],
['Inverse Head and Shoulders','चार्ट पैटर्न','गिरावट में head सबसे नीचे और दोनों ओर ऊँचे lows बनते हैं।','बायाँ कंधा, गहरा head, दायाँ कंधा और neckline।','Neckline के ऊपर क्लोज/रिटेस्ट और वॉल्यूम देखें।','लो 80, head 70, दूसरा कंधा 82; 95 neckline पार होने पर पुष्टि।'],
['Ascending Triangle','चार्ट पैटर्न','समान resistance पर दबाव और ऊँचे lows बढ़ती मांग दिखा सकते हैं।','ऊपर लगभग सपाट resistance और नीचे rising support।','वॉल्यूम के साथ resistance breakout और retest की पुष्टि लें।','रेज़िस्टेंस 150 पर तीन बार रुका; lows 132, 138, 144 बने।'],
['Descending Triangle','चार्ट पैटर्न','समान support पर दबाव और lower highs विक्रेताओं की ताकत दिखा सकते हैं।','नीचे सपाट support और ऊपर falling resistance।','Support के नीचे क्लोज/रिटेस्ट के बिना ब्रेकडाउन न मानें।','सपोर्ट 90 पर तीन बार आया; highs 108, 102, 96 बने।'],
['Symmetrical Triangle','चार्ट पैटर्न','Lower highs और higher lows से volatility सिकुड़ती है; दिशा तय नहीं।','दो converging trendlines और घटता price range।','किसी भी दिशा के साफ breakout, volume और retest की प्रतीक्षा करें।','हाई 210, 202, 195 और लो 170, 177, 184—रेखाएँ मिलती हैं।'],
['Bull Flag','चार्ट पैटर्न','तेज़ उछाल के बाद हल्का नीचे/साइडवे चैनल profit booking हो सकता है।','तेज़ flagpole और छोटा downward-sloping parallel channel।','ऊपरी channel breakout और वॉल्यूम की पुष्टि लें।','भाव 100 से 130 उछला, 124–128 में ठहरा; 128 के ऊपर क्लोज देखें।'],
['Bear Flag','चार्ट पैटर्न','तेज़ गिरावट के बाद हल्का ऊपर/साइडवे चैनल अस्थायी pullback हो सकता है।','नीचे जाता flagpole और छोटा upward-sloping channel।','निचले channel के नीचे क्लोज और वॉल्यूम देखें।','भाव 200 से 170 गिरा, 172–176 तक लौटा; 172 के नीचे पुष्टि देखें।'],
['Cup and Handle','चार्ट पैटर्न','गोल आधार के बाद छोटा pullback बनता है; neckline पार होने पर मांग बढ़ सकती है।','U आकार का cup और दाईं ओर छोटा handle।','Cup rim के ऊपर वॉल्यूम सहित breakout और retest देखें।','दोनों rim 300 के पास, cup base 260 और handle 288; 300 पार होने पर पुष्टि।']
];
const TOTAL=25,PER=1,W=2140,H=1200;
if(P.length!==25)throw new Error('Chart library must contain exactly 25 unique core patterns');let current=0;try{current=Math.max(0,Math.min(TOTAL-1,Number(localStorage.getItem('gtn_chart_current'))||0))}catch{}let filter='सभी',query='';
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296}}
function data(index,p){
 const r=rng(index*7919+p*104729+173),base=100+(p%7)*17+(index%PER)*.11,scale=1+(index%13)*.015;
 const shapes=[
 [[0,100],[4,110],[8,102],[12,120],[17,104],[22,120],[27,101],[33,94]],
 [[0,120],[5,106],[10,94],[15,106],[20,94.5],[26,111],[33,121]],
 [[0,100],[4,112],[8,105],[13,124],[17,106],[22,115],[27,106],[33,99]],
 [[0,120],[5,108],[9,115],[14,92],[18,112],[23,103],[28,114],[33,123]],
 [[0,96],[4,110],[8,102],[12,110],[16,104],[20,110],[24,107],[28,110],[33,114]],
 [[0,116],[4,100],[8,108],[12,100],[16,105],[20,100],[24,103],[28,100],[33,95]],
 [[0,116],[4,102],[8,111],[12,104],[16,108],[20,105],[24,107],[28,106],[33,117]],
 [[0,90],[6,100],[12,116],[16,132],[20,126],[24,129],[28,123],[33,138]],
 [[0,138],[6,126],[12,108],[16,90],[20,95],[24,92],[28,98],[33,82]],
 [[0,120],[4,110],[8,100],[12,93],[16,90],[20,94],[24,104],[28,113],[30,108],[33,116]]
 ];
 let closes=[];
 if(p>=15){const pts=shapes[p-15];for(let i=0;i<34;i++){let j=0;while(j<pts.length-2&&i>pts[j+1][0])j++;const x0=pts[j][0],y0=pts[j][1],x1=pts[j+1][0],y1=pts[j+1][1],t=(i-x0)/(x1-x0);closes.push(base+(y0+(y1-y0)*t+(r()-.5)*.9-100)*scale)}}
 else{const slope=[-.55,-.72,-.55,.72,.72,-.65,.68,-.65,.68,-.72,.72,.8,-.8,.35,.08][p];for(let i=0;i<34;i++)closes.push(base+(i-16)*slope*scale+(r()-.5)*1.1)}
 const bars=[];for(let i=0;i<34;i++){const c=closes[i],o=i?closes[i-1]+(r()-.5)*1.4:c+(r()-.5);bars.push({o,c,h:Math.max(o,c)+.7+r()*1.4,l:Math.min(o,c)-.7-r()*1.4})}
 const level=closes[30];
 const put=(i,o,c,up=1,down=1)=>{bars[i]={o:level+o*scale,c:level+c*scale,h:level+(Math.max(o,c)+up)*scale,l:level+(Math.min(o,c)-down)*scale}};
 if(p===0)put(33,1,1.04,3.1,2.8);
 if(p===1)put(33,0,1.7,1.1,7.5);
 if(p===2)put(33,0,.35,7.5,1.1);
 if(p===3)put(33,0,-.25,7.5,1);
 if(p===4)put(33,0,.35,1,7.5);
 if(p===5){put(32,2,-2);put(33,-2.5,3)}
 if(p===6){put(32,-2,2);put(33,2.5,-3)}
 if(p===7){put(32,2,-2);put(33,-2.7,1.2)}
 if(p===8){put(32,-2,2);put(33,2.7,-1.2)}
 if(p===9){put(31,2,-2.5);put(32,-.5,-.2,1.2,1.2);put(33,-1.5,3.2)}
 if(p===10){put(31,-2,2.5);put(32,.5,.2,1.2,1.2);put(33,1.5,-3.2)}
 if(p===11){put(31,-3,-.5);put(32,-1,1.5);put(33,.5,3.2)}
 if(p===12){put(31,3,.5);put(32,1,-1.5);put(33,-.5,-3.2)}
 if(p===13)put(33,-4,4,.15,.15);
 if(p===14)put(33,0,.18,3.2,3);
 return bars;
}
function svgFor(index,p){const d=data(index,p),pad=130,top=160,bottom=980,left=120,right=2020,lo=Math.min.apply(null,d.map(x=>x.l)),hi=Math.max.apply(null,d.map(x=>x.h)),span=hi-lo||1,y=v=>bottom-(v-lo)/span*(bottom-top),step=(right-left)/d.length,bw=step*.48;let candles='',grid='';d.forEach((v,i)=>{const x=left+i*step+step/2,up=v.c>=v.o,col=up?'#16866b':'#c65c66',yt=y(Math.max(v.o,v.c)),yb=y(Math.min(v.o,v.c));candles+='<line x1="'+x+'" y1="'+y(v.h)+'" x2="'+x+'" y2="'+y(v.l)+'" stroke="'+col+'" stroke-width="5"/><rect x="'+(x-bw/2)+'" y="'+yt+'" width="'+bw+'" height="'+Math.max(5,yb-yt)+'" rx="3" fill="'+col+'"/>'});for(let i=0;i<6;i++){let yy=top+i*(bottom-top)/5,val=hi-i*(hi-lo)/5;grid+='<line x1="'+left+'" y1="'+yy+'" x2="'+right+'" y2="'+yy+'" stroke="#bba99c" stroke-opacity=".3" stroke-width="2"/><text x="2040" y="'+(yy+8)+'" font-size="26" fill="#89776c">'+val.toFixed(2)+'</text>'}const name=P[p][0],id='chart'+index;return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+name+' उदाहरण '+(index+1)+'"><rect width="2140" height="1200" fill="#f7efe8"/><text x="120" y="78" font-family="sans-serif" font-size="42" font-weight="700" fill="#6d4545">'+name+' · अध्ययन उदाहरण #'+(index+1)+'</text><text x="120" y="122" font-family="sans-serif" font-size="25" fill="#8b776c">काल्पनिक OHLC डेटा · शैक्षिक उपयोग · '+P[p][1]+'</text>'+grid+candles+'<line x1="120" y1="980" x2="2020" y2="980" stroke="#8c7769" stroke-width="3"/><text x="120" y="1080" font-family="sans-serif" font-size="25" fill="#8b776c">34 कैंडल · पैटर्न उदाहरण '+(index+1)+' / 25</text><text x="120" y="1130" font-family="sans-serif" font-size="22" fill="#8b776c">2140 × 1200 px · पुष्टि अगले price action से करें</text></svg>'}
function matches(p){let saved=[];try{saved=JSON.parse(localStorage.getItem('gtn_chart_bookmarks')||'[]')}catch{}return(filter==='मेरे Bookmark'?saved.includes(p):(filter==='सभी'||P[p][1]===filter))&&(!query||P[p].join(' ').toLowerCase().includes(query.toLowerCase()))}
function render(){let p=Math.floor(current/PER),v=current%PER,x=P[p];let bm=[];try{bm=JSON.parse(localStorage.getItem('gtn_chart_bookmarks')||'[]')}catch{}$('chartBookmark').textContent=bm.includes(current)?'★ Saved':'☆ Bookmark';$('chartCount').textContent='25 अलग पैटर्न उदाहरण · हर पैटर्न का एक साफ़, अलग चार्ट';$('chartNumber').textContent='उदाहरण '+(current+1)+' / 25';$('chartName').textContent=x[0];$('chartCategory').textContent=x[1];$('chartSvg').innerHTML=svgFor(current,p);$('chartWhy').textContent=x[2];$('chartHow').textContent=x[3];$('chartAction').textContent=x[4];$('chartExample').textContent=x[5];$('chartPatternCount').textContent='पैटर्न '+(p+1)+' / '+P.length+' · संस्करण '+(v+1)+' / '+PER;$('chartPrev').disabled=current===0;$('chartNext').disabled=current===TOTAL-1}
function go(n){current=Math.max(0,Math.min(TOTAL-1,n));try{localStorage.setItem('gtn_chart_current',String(current))}catch{}render();$('chartPanel').scrollTop=0}
function filters(){const box=$('chartFilters');box.textContent='';['सभी','कैंडलस्टिक','चार्ट पैटर्न','मेरे Bookmark'].forEach(c=>{let b=document.createElement('button');b.className='chip'+(filter===c?' on':'');b.textContent=c;b.onclick=()=>{filter=c;filters();let n=P.findIndex((x,i)=>matches(i));go(Math.max(0,n)*PER)};box.appendChild(b)});const list=$('chartPatternList');list.textContent='';P.forEach((x,i)=>{let b=document.createElement('button');b.className='chip';b.textContent=x[0];b.hidden=!matches(i);b.onclick=()=>go(i*PER);list.appendChild(b)})}
$('chartBookmark').onclick=()=>{let a=[];try{a=JSON.parse(localStorage.getItem('gtn_chart_bookmarks')||'[]')}catch{}a=a.includes(current)?a.filter(x=>x!==current):[...a,current];localStorage.setItem('gtn_chart_bookmarks',JSON.stringify(a));render()};
$('chartSearch').addEventListener('input',e=>{query=e.target.value.trim();filters()});$('chartPrev').onclick=()=>go(current-1);$('chartNext').onclick=()=>go(current+1);$('chartRandom').onclick=()=>go((current+137)%TOTAL);$('chartDownload').onclick=()=>{let blob=new Blob([svgFor(current,Math.floor(current/PER))],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='gtn-chart-'+String(current+1).padStart(4,'0')+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)};window.initChartAcademy=()=>{filters();render()};
})();
