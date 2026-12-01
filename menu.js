(()=>{'use strict';
const $=id=>document.getElementById(id);
const open=()=>{document.body.classList.add('menu-open');$('menuOpen').setAttribute('aria-expanded','true')};
const close=()=>{document.body.classList.remove('menu-open');$('menuOpen').setAttribute('aria-expanded','false')};
const b=document.createElement('button');b.id='menuOpen';b.type='button';b.textContent='⋮';b.setAttribute('aria-label','सभी विषय खोलें');b.setAttribute('aria-expanded','false');b.onclick=open;
const shade=document.createElement('div');shade.id='menuShade';shade.onclick=close;
const drawer=document.createElement('aside');drawer.id='topicDrawer';drawer.setAttribute('aria-label','विषय और मेन्यू');drawer.innerHTML=`
<div class="drawer-head"><strong>Gopal Tiwari Nohar AI</strong><button id="menuClose" aria-label="बंद करें">×</button></div>
<button class="drawer-new" id="drawerNew">＋ नई चैट</button>
<div class="drawer-label">आपके विषय</div>
<nav class="drawer-list">
<button data-go="chat"><span>💬</span> AI चैट</button>
<button data-go="chats"><span>🕘</span> पुरानी चैट</button>
<button data-go="india"><span>📈</span> इंडियन शेयर बाजार</button>
<button data-go="marketNews" data-news-category="sharemarket"><span>📰</span> शेयर बाज़ार की लाइव खबरें</button>
<button data-go="forex"><span>💱</span> फॉरेक्स मार्केट</button>
<button data-go="marketNews" data-news-category="forexonly"><span>📰</span> Forex की लाइव खबरें</button>
<button data-go="academy" data-course="forex"><span>🎓</span> Forex सीखें</button>
<button data-go="academy" data-course="share"><span>📚</span> भारतीय शेयर बाज़ार सीखें</button>
<button data-go="chartAcademy"><span>📊</span> चार्ट सीखें · 25 अलग पैटर्न</button>
<button data-go="tools"><span>🧰</span> 293 टूल्स</button>
<button data-go="library"><span>📚</span> मुफ़्त पुस्तकालय</button>
<button data-go="offline"><span>📥</span> ऑफ़लाइन पुरानी चैट</button>
<button data-go="privacy"><span>🔒</span> Privacy Policy</button>
<button data-go="about"><span>ℹ️</span> About</button>
<button data-go="contact"><span>✉️</span> संपर्क</button>
</nav>
<div class="drawer-foot drawer-list">
<button data-go="cfg"><span>⚙️</span> सेटिंग</button>
<button data-go="home"><span>⌂</span> होम</button>
</div>`;
document.body.append(b,shade,drawer);
$('menuClose').onclick=close;
$('drawerNew').onclick=()=>{close();const n=$('newchat');if(n)n.click();const c=document.querySelector('[data-go="chat"]');if(c)c.click()};
drawer.addEventListener('click',e=>{if(e.target.closest('[data-go]'))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
const top=document.createElement('button');top.id='backTop';top.type='button';top.textContent='↑';top.setAttribute('aria-label','पेज के ऊपर जाएँ');top.title='ऊपर जाएँ';top.onclick=()=>{const active=document.querySelector('.screen.on');if(!active)return;const target=active.id==='chat'?$('log'):active.querySelector('.panel,.mk')||active;target.scrollTo({top:0,behavior:'smooth'});};document.body.appendChild(top);
const watchScroll=()=>{const active=document.querySelector('.screen.on');if(!active)return;const target=active.id==='chat'?$('log'):active.querySelector('.panel,.mk')||active;top.classList.toggle('visible',!!target&&target.scrollTop>220)};
document.addEventListener('scroll',watchScroll,true);document.addEventListener('click',e=>{if(e.target.closest('[data-go]'))setTimeout(watchScroll,60)});setTimeout(watchScroll,300);
})();