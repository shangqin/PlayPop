import {strategyUndo,strategyKeys} from './strategy.js';
import {collections} from './campaigns.js';
import {createMusic} from './music.js';
import {creators,games,player,tick,act,draw,ghost,demoAdvance,takeover} from './games.js';
const $=s=>document.querySelector(s),feed=$('#feed'),sheet=$('#sheet'),body=$('#sheet-body');
const button=(klass,label,html='')=>'<button class="'+klass+'" aria-label="'+label+'">'+(html||label)+'</button>';
const jump=(g,i)=>'<button class="jump" data-index="'+i+'"><span class="chip" style="background:'+g.accent+'">'+g.icon+'</span><span><strong>'+g.name+'</strong><small>'+creators[g.author].name+' · '+g.tag+'</small></span></button>';
const prefers=matchMedia('(prefers-reduced-motion: reduce)').matches;
let active=0,muted=true,toastId,frame,visible=true,ready=false;
const stored=(key,init)=>{try{return JSON.parse(localStorage.getItem(key))??init}catch{return init}};
const store=(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val))}catch{}};
let liked=new Set(stored('swipe-arcade-likes',[])),events=stored('swipe-arcade-events',[]);
function log(type,id){events.push([type,id]);if(events.length>500)events=events.slice(-500);store('swipe-arcade-events',events)}
function toast(s){clearTimeout(toastId);$('#toast').textContent=s;toastId=setTimeout(()=>$('#toast').textContent='',2300)}
const music=createMusic();
let musicIntent=0;
const cleared=new Set(stored('playpop-cleared',[]));
function tone(win){if(!muted)music.effect(win)}
function chooseLevel(i){sheet.close();go(i,false)}
function groupView(id){
 const c=collections.find(x=>x.id===id);if(!c)return;
 const rows=games.map((g,i)=>g.series===id?[g,i]:null).filter(Boolean);
 const done=rows.filter(([g])=>cleared.has(g.id)).length;
 show(c.name,'<p>'+c.hook+'</p><p class="eyebrow">已通关 '+done+' / '+c.count+'</p>'+rows.map(([g,i])=>'<button class="jump" data-index="'+i+'"><span class="chip" style="background:'+g.accent+'">'+g.level+'</span><span><strong>'+g.subtitle+'</strong><small>'+(cleared.has(g.id)?'已通关':'可试玩')+'</small></span></button>').join(''));
 body.querySelectorAll('[data-index]').forEach(btn=>btn.onclick=()=>chooseLevel(+btn.dataset.index));
}
function library(){
 show('游戏合集','<p>一屏一关。可以自由选关，通关记录只保存在本机。</p>'+collections.map(c=>'<button class="jump" data-series="'+c.id+'"><span class="chip" style="background:'+c.accent+'">'+c.icon+'</span><span><strong>'+c.name+'</strong><small>'+c.tag+' · '+c.count+' 关</small></span></button>').join('')+'<p class="eyebrow">经典短局</p>'+games.map((g,i)=>g.series?'':jump(g,i)).join(''));
 body.querySelectorAll('[data-series]').forEach(btn=>btn.onclick=()=>groupView(btn.dataset.series));
 body.querySelectorAll('[data-index]').forEach(btn=>btn.onclick=()=>chooseLevel(+btn.dataset.index));
}
$('#library').onclick=library;
const cards=games.map((g,i)=>{
 const el=document.createElement('article');
 el.className='scene';el.setAttribute('aria-label',g.name);
 el.style.setProperty('--accent',g.accent);el.style.background=g.bg;
 el.innerHTML='<canvas class="art" aria-hidden="true"></canvas>'+button('playfield','操作：'+g.name)+
 '<div class="feedback"><span class="pill state">演示中</span><span class="pill meter">'+g.tag+'</span></div>'+
 '<div class="info"><div class="meta">'+button('author','查看'+creators[g.author].name+'的作品','<span class="avatar">'+creators[g.author].mark+'</span>'+creators[g.author].name)+'<span class="tag">短局 · '+g.tag+'</span></div>'+
 '<h2>'+g.name+'</h2>'+(g.series?'<p class="level">第 '+g.level+' / '+g.total+' 关 · '+g.subtitle+'</p>':'')+'<p>'+g.hook+'</p><div class="actions">'+button('play','从头玩')+(g.series?button('sub levels','选关'):'')+(g.untimed?'<button class="sub undo" type="button" disabled>撤销</button>':'')+'</div></div><div class="sideacts">'+button('sub like','收藏','♡<small>收藏</small>')+button('sub share','复制场景链接','↗<small>分享</small>')+'</div>'+
 '<div class="banner" hidden role="status"><strong></strong><p></p>'+button('again','再玩一次')+(g.series&&g.level<g.total?button('advance','下一关'):'')+'</div>';
 feed.append(el);
 const canvas=el.firstElementChild,c={g,el,canvas,context:canvas.getContext('2d'),s:null,demo:player(g),result:false,lastStatus:'',lastMeter:''};
 const q=s=>el.querySelector(s);
 q('.playfield').addEventListener('click',e=>{const b=canvas.getBoundingClientRect();const h=b.height/b.width*360,shift=Math.min(18,Math.max(-10,(h-500)*.05));take(i,e.detail?((e.clientX-b.left)/b.width*360):180,!e.detail,(e.clientY-b.top)/b.width*360-shift,h)});
 q('.undo')?.addEventListener('click',()=>{if(i===active&&c.s&&strategyUndo(g,c.s)){render(c);display(c)}});
 q('.levels')?.addEventListener('click',()=>groupView(g.series));
 q('.advance')?.addEventListener('click',()=>{const j=games.findIndex(x=>x.series===g.series&&x.level===g.level+1);if(j>=0)go(j,false)});
 q('.play').addEventListener('click',()=>startOver(i));
 q('.author').addEventListener('click',()=>profile(g.author));
 q('.like').addEventListener('click',()=>{liked.has(g.id)?liked.delete(g.id):liked.add(g.id);store('swipe-arcade-likes',[...liked]);likeLabel(c);toast(liked.has(g.id)?'已收藏到本机':'已取消收藏')});
 q('.share').addEventListener('click',()=>copy(g));
 q('.again').addEventListener('click',()=>{log('replay',g.id);startOver(i);q('.playfield').focus({preventScroll:true})});
 likeLabel(c);
 return c;
});
$('#sound').onclick=async()=>{
 const k=++musicIntent;muted=!muted;
 if(muted)music.mute();
 const ok=muted||await music.enable(cards[active].g.type);
 if(k!==musicIntent)return;
 if(!ok)muted=true;
 if(!muted)music.select(cards[active].g.type);
 $('#sound').setAttribute('aria-pressed',String(!muted));
 $('#sound').setAttribute('aria-label',muted?'开启配乐':'关闭配乐');toast(!ok?'浏览器暂未允许播放':muted?'已静音':'配乐已开，滑动会切歌');
};
function likeLabel(c){const b=c.el.querySelector('.like'),x=liked.has(c.g.id);b.innerHTML=x?'♥<small>已收藏</small>':'♡<small>收藏</small>';b.setAttribute('aria-pressed',String(x))}
function show(title,html){
 body.innerHTML='<button class="close">关闭</button><p class="eyebrow">PLAYPOP</p><h2>'+title+'</h2>'+html;
 body.querySelector('.close').onclick=()=>sheet.close();if(!sheet.open)sheet.showModal();
 const stats=body.querySelector('#stats');if(stats)stats.onclick=()=>{
  const n=k=>events.filter(e=>e[0]===k).length;
  show('本机试玩记录','<p>场景曝光：'+n('view')+' 次<br>开始游戏：'+n('start')+' 次<br>完成（含失败）：'+n('finish')+' 次<br>重玩：'+n('replay')+' 次</p><p>只统计这个浏览器，最多保留最近 500 条事件，无账号或服务器统计。</p>');
 };
}
function profile(id){
 const a=creators[id],children=games.map((g,i)=>g.author===id&&(!g.series||g.level===1)?jump(g,i):'').join('');
 log('author',id);show(a.name,'<p>'+a.bio+'</p><p class="eyebrow">该作者的所有作品 · '+games.filter(g=>g.author===id&&(!g.series||g.level===1)).length+'</p>'+children);
 body.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{sheet.close();go(+b.dataset.index)});
}
async function copy(g){
 const u=new URL(location.href);u.hash=g.id;
 try{await navigator.clipboard.writeText(u.href);toast('场景链接已复制')}catch{
  show('场景链接','<p>长按或选中复制。当前站点如为私有，仅有权限的账号能打开。</p><input id="shareurl" readonly style="width:100%;font:inherit">');
  const input=$('#shareurl');input.value=u.href;input.select();
 }
}
function reset(c){c.s=null;c.demo=player(c.g);c.result=false;c.el.querySelector('.banner').hidden=true;display(c)}
function startOver(i){
 if(i!==active)return;
 const c=cards[i];reset(c);c.s=takeover(c.g,c.demo,true);log('start',c.g.id);render(c);display(c);
}
function take(i,x,key=false,y=240,h=500){
 const c=cards[i];if(i!==active||sheet.open||c.s?.ended)return;
 if(!c.s&&c.demo.ended){startOver(i);return}
 if(!c.s){c.s=takeover(c.g,c.demo);c.s.justHanded=true;log('start',c.g.id)}
 const prior=c.s.points;
 act(c.g,c.s,x,key&&c.g.type!=='tap',y,h);
 delete c.s.justHanded;
 if(c.s.points>prior)tone(true);
 render(c);display(c);
}
function display(c){
 const {s,g}=c;
 let left=c.demo.ended?'演示完成 · 点一下从头玩':'自动试玩 · 点画面接手',right=c.demo.points+'/'+g.goal;
 if(s){
  left=s.ended?(s.ended==='win'?'挑战成功':'本局结束'):(s.age-s.last<.8&&s.feedback?s.feedback:'挑战中');
  right=s.points+'/'+g.goal+' · '+(g.type==='merge'?'剩 '+s.c.steps+' 步':Math.max(0,Math.ceil(g.limit-s.age))+' 秒');
 }
 if(g.untimed){
  const a=s||c.demo;
  right=g.type==='depot'?'泊位 '+a.points+'/'+g.goal+' · '+a.c.moves+' 步':'亮 '+(g.goal-a.points)+' 盏 · '+a.c.moves+' 步';
  c.el.querySelector('.undo').disabled=!s||!s.c.history.length||!!s.ended;
 }
 if(left!==c.lastStatus){c.el.querySelector('.state').textContent=left;c.lastStatus=left}
 if(right!==c.lastMeter){c.el.querySelector('.meter').textContent=right;c.lastMeter=right}
 if(s?.ended&&!c.result){
  c.result=true;log('finish',g.id);
  if(s.ended==='win'&&g.series){cleared.add(g.id);store('playpop-cleared',[...cleared])}
  const b=c.el.querySelector('.banner');
  b.querySelector('strong').textContent=s.ended==='win'?'拿下这一局！':'差一点，下局见';
  b.querySelector('p').textContent=s.ended==='lose'&&g.type==='merge'?s.feedback:'完成 '+s.points+' / '+g.goal+' · 可以重试，也可以上滑';
  if(b.querySelector('.advance'))b.querySelector('.advance').hidden=s.ended!=='win';
  b.hidden=false;
 }
}
function render(c){
 const {canvas,context,g,s}=c;
 if(!context)return;
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
 const w=Math.ceil(rect.width*dpr),h=Math.ceil(rect.height*dpr);
 if(w<1||h<1)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const k=w/360;
 context.setTransform(k,0,0,k,0,0);
 const state=s||c.demo;
 draw(context,g,state,state.phase,true,h/k,!s);
}
function warm(i){
 for(let j=0;j<cards.length;j++){
  const c=cards[j];
  if(Math.abs(j-i)<=1)render(c);
  else if(c.canvas.width!==1||c.canvas.height!==1){c.canvas.width=1;c.canvas.height=1}
 }
}
function select(i){
 if(i!==active){const prev=cards[active];if(prev.s&&!prev.s.ended)log('leave',prev.g.id);reset(prev);render(prev)}
 active=i;warm(i);music.select(cards[i].g.type);
 $('#index').textContent=String(i+1).padStart(2,'0')+' / '+cards.length;
 if(ready&&location.hash!=='#'+cards[i].g.id)history.replaceState(null,'','#'+cards[i].g.id);
 log('view',cards[i].g.id);
}
function go(i,smooth=true){
 if(i<0||i>=cards.length)return;
 const y=cards[i].el.offsetTop;
 feed.scrollTo({top:y,behavior:smooth&&!prefers?'smooth':'instant'});
 if(!smooth||prefers){if(active!==i)select(i);render(cards[i])}
}
let scrollTimer=0;
function settle(){
 const i=Math.round(feed.scrollTop/(feed.clientHeight||1));
 if(i!==active&&cards[i])select(i);
}
feed.addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(settle,85)},{passive:true});
feed.addEventListener('scrollend',settle,{passive:true});
document.addEventListener('keydown',e=>{
 if(sheet.open||e.metaKey||e.ctrlKey||e.altKey)return;
 const c=cards[active],k=e.key.toLowerCase();
 if(c.g.untimed&&c.s&&!c.s.ended&&!e.target.closest('button,a,input')&&['w','a','s','d','z',' '].includes(k)){
  e.preventDefault();if(k==='z'){if(!e.repeat)strategyUndo(c.g,c.s)}else if(!e.repeat)strategyKeys(c.g,c.s,k);
  render(c);display(c);return;
 }
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){e.preventDefault();go(active+(['ArrowDown','PageDown'].includes(e.key)?1:-1))}
 if(e.code==='Space'&&!e.repeat&&!e.target.closest('button,a,input')){e.preventDefault();const c=cards[active];take(active,c.g.type==='tap'?60+ghost(c.s?.phase??c.demo.phase)*120:180,true)}
 if(['1','2','3'].includes(e.key)&&!e.repeat&&!e.target.closest('input'))take(active,(+e.key-.5)*120,false);
});
let last=performance.now();
function loop(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 const c=cards[active];
 if(visible&&!sheet.open){
  if(c.s&&!c.s.ended)tick(c.g,c.s,dt);
  if(!c.s&&!prefers){
   if(c.demo.ended){c.demo.demoDone=(c.demo.demoDone||0)+dt;if(c.demo.demoDone>1.0)c.demo=player(c.g)}
   else demoAdvance(c.g,c.demo,dt);
  }
  render(c);display(c);
 }
 frame=requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;music.visible(visible);last=performance.now()});
window.addEventListener('resize',()=>{warm(active);go(active,false)},{passive:true});
const at=games.findIndex(g=>'#'+g.id===location.hash);
if(at>0)go(at,false);else select(0);ready=true;
window.addEventListener('hashchange',()=>{const j=games.findIndex(g=>'#'+g.id===location.hash);if(j>=0)go(j,false)});
frame=requestAnimationFrame(loop);

let installPrompt;
const installButton=document.querySelector('#install');
const full=document.querySelector('#full');
if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
 full.hidden=false;
 full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('请从手机桌面打开，体验沉浸式显示')}};
}
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(standalone){installButton.hidden=true;full.hidden=true}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
window.addEventListener('appinstalled',()=>{installPrompt=null;installButton.hidden=true});
installButton.onclick=async()=>{
 if(installPrompt){const prompt=installPrompt;installPrompt=null;try{await prompt.prompt()}catch{};return}
 show('添加到手机桌面','<p><strong>iPhone</strong>：在 Safari 点「分享」，选「添加到主屏幕」，若有「以网页 App 打开」，保持开启。</p><p><strong>Android</strong>：在 Chrome 菜单选「安装应用」或「添加到主屏幕」。</p><p>从新图标打开，即可隐藏普通浏览器地址栏。</p>');
};
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
