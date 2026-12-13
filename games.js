import {strategyPoints} from './strategy.js';
import {campaignLevels,fresh,campaignTick,campaignAct,campaignDraw,plan,move,marker} from './campaigns.js';
export const creators={
 neon:{name:'霓虹工坊',mark:'N',bio:'做那些来不及想、手已经先动了的街机。'},
 soft:{name:'软着陆',mark:'S',bio:'给忙碌的人做一口就能吃完的小玩具。'},
 orbit:{name:'轨道事务所',mark:'O',bio:'喜欢节奏、精确时机和一点点宇宙噪声。'}
};
export const games=[...campaignLevels,
 {id:'night-run',type:'dodge',name:'夜班飞车',en:'NIGHT RUN',author:'neon',icon:'▰',tag:'反应',hook:'躲过 5 辆车。点哪条线，就换到哪条线。',action:'点击换道',accent:'#daff67',bg:'#10112a',goal:5,limit:13},
 {id:'tower',type:'stack',name:'布丁摩天楼',en:'SOFT STACK',author:'soft',icon:'▤',tag:'时机',hook:'对准下层，点一下落下。接稳 4 块布丁。',action:'放下布丁',accent:'#ffd46e',bg:'#471e39',goal:4,limit:17},
 {id:'orbit',type:'ring',name:'轨道接力',en:'ORBIT SYNC',author:'orbit',icon:'◎',tag:'节奏',hook:'光点经过亮区时点按。命中 3 次。',action:'点击同步',accent:'#6affdf',bg:'#0d2438',goal:3,limit:17},
 {id:'hoop',type:'hoop',name:'天台三分球',en:'HIGH RISE',author:'neon',icon:'◉',tag:'投篮',hook:'力度指针进入亮区时出手，投进 3 球。',action:'点击出手',accent:'#ff9b6b',bg:'#4b2246',goal:3,limit:17},
 {id:'ghost',type:'tap',name:'捉迷藏电台',en:'PIP POP',author:'soft',icon:'✦',tag:'眼力',hook:'小精灵会在三扇窗间跳。点中它 5 次。',action:'点击窗户',accent:'#fba6fc',bg:'#322351',goal:5,limit:15},
 {id:'pulse',type:'switch',name:'月面三色锁',en:'MOON LOCK',author:'orbit',icon:'◆',tag:'解谜',hook:'点按转动色块，让三格跟上方目标一致。',action:'点击色块',accent:'#98b9ff',bg:'#172444',goal:3,limit:20}
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lane=x=>clamp(Math.floor(x/120),0,2);
export const swing=(t,p=2)=>.5+.5*Math.sin(t*Math.PI*2/p);
export const ring=(t)=>((t*.56+.04)%1+1)%1;
export const ghost=(t)=>[1,0,2,1,2,0][Math.floor(t*1.55)%6];
export const road=[1,0,2,1,2];
export const colors=['#ff8b81','#ffe47b','#78f1d4'];
export function player(g,previewElapsed=0){
 const initial={age:0,phase:previewElapsed,points:0,tries:0,ended:'',last:-20,feedback:'',lane:1,checked:0,hp:2,blocks:[{x:180,w:125}],tiles:[0,1,2]};
 if(g.type==='dodge')initial.phase=0;
 if(g.series)initial.c=fresh(g);
 if(g.untimed)initial.points=strategyPoints(g,initial);
 return initial;
}
export function tick(g,s,dt){
 if(s.ended)return;
 s.age+=dt;s.phase+=dt;
 if(g.series)campaignTick(g,s,dt);
 if(g.type==='dodge'){
  while(s.checked<road.length && s.age >= .93+s.checked*1.28){
   const hit=road[s.checked]===s.lane;
   if(hit){s.hp--;s.feedback='擦碰！';s.last=s.age;s.flashed=true}
   else{s.points++;s.feedback='漂亮闪避！';s.last=s.age;s.flashed=false}
   s.checked++;
   if(s.hp===0){s.ended='lose';break}
   if(s.checked===road.length){s.ended=s.points===g.goal?'win':'lose';break}
  }
 }
 if(!g.untimed&&g.type!=='merge'&&s.age>=g.limit&&!s.ended)s.ended='lose';
}
export function act(g,s,x,keyboard=false,y=240,h=500){
 if(s.ended)return;
 if(g.series){campaignAct(g,s,x,y,h,keyboard);return}
 const l=keyboard?1:lane(x);
 if(g.type==='dodge'){s.lane=keyboard?(s.lane+1)%3:l;return}
 if(g.type==='switch'){
  const i=keyboard?s.tries%3:l;s.tiles[i]=(s.tiles[i]+1)%3;s.tries++;
  s.points=s.tiles.filter((x,i)=>x===[1,2,0][i]).length;
  if(s.points===3)s.ended='win';return;
 }
 if(s.age-s.last<.24)return;
 s.tries++;s.last=s.age;
 let ok=false;
 if(g.type==='stack'){
  const old=s.blocks.at(-1),x=65+swing(s.phase,2.4)*230;
  const left=Math.max(x-old.w/2,old.x-old.w/2),right=Math.min(x+old.w/2,old.x+old.w/2);
  if(right-left>=22){ok=true;s.blocks.push({x:(left+right)/2,w:right-left})}
 }
 if(g.type==='ring'){const a=ring(s.phase);ok=a>=.66&&a<=.86}
 if(g.type==='hoop'){const a=swing(s.phase,2.15);ok=a>=.57&&a<=.80}
 if(g.type==='tap')ok=l===ghost(s.phase);
 if(ok)s.points++;
 s.flashed=!ok;s.feedback=ok?({stack:'稳稳接住！',ring:'同步成功！',hoop:'空心入网！',tap:'捉到了！'}[g.type]):'差一点，再试试';
 if(s.points>=g.goal)s.ended='win';
}
function rounded(c,x,y,w,h,r=10){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));c.fill()}
function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function shape(c,pts){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
function label(c,str,x,y,size=13,color='#edf0fa',weight=750){c.fillStyle=color;c.textAlign='center';c.font=weight+' '+size+'px system-ui,sans-serif';c.fillText(str,x,y)}
function car(c,x,y,color,enemy){
 c.fillStyle='#101127';rounded(c,x-28,y-23,56,51,13);
 c.fillStyle=color;rounded(c,x-25,y-28,50,54,11);
 c.fillStyle='#273252';rounded(c,x-17,y-15,34,15,5);
 c.fillStyle=enemy?'#ffdb7c':'#f8fffb';rounded(c,x-19,y+13,12,5,2);rounded(c,x+7,y+13,12,5,2);
}
export function draw(c,g,s,t,live,h=500,showDemoInput=false){
 const yshift=Math.min(18,Math.max(-10,(h-500)*.05));
 c.clearRect(0,0,360,h);c.save();c.translate(0,yshift);
 const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,g.bg);bg.addColorStop(.56,g.bg);bg.addColorStop(1,'#101525');c.fillStyle=bg;c.fillRect(0,-25,360,h+50);
 const mid=h*.45,k=clamp(h/500,.8,1.4);
 c.fillStyle=g.accent;c.globalAlpha=.82;circle(c,267,mid-81*k,45*k);c.globalAlpha=1;
 for(let i=0;i<32;i++){const x=(i*91+17)%360,y=(i*37)%Math.floor(h*.58)+36;c.fillStyle=i%3===0?g.accent:'#fff';c.globalAlpha=.23;circle(c,x,y,i%4===0?1.2:.75)}c.globalAlpha=1;
 if(!g.untimed&&g.type!=='merge')label(c,g.en,180,Math.max(78,mid-101*k),12,'#fff0ee',820);
 if(g.series){
  campaignDraw(c,g,s,h,{round:rounded,label,dot:circle});
 }else if(g.type==='dodge'){
  c.fillStyle='#18182e';shape(c,[[91,mid-76*k],[269,mid-76*k],[337,mid+133*k],[23,mid+133*k]]);
  for(let i=0;i<2;i++){c.strokeStyle='#5c5b7e';c.lineWidth=2;c.setLineDash([8,9]);c.lineDashOffset=-(t*42)%17;c.beginPath();c.moveTo(144+i*72,mid-76*k);c.lineTo(121+i*118,mid+130*k);c.stroke()}c.setLineDash([]);
  const age=live?s.age:(t%1.8)*.52,i=live?s.checked:0,rem=.93+i*1.28-age;
  if(i<road.length){const y=mid+85*k-rem*127*k;car(c,62+road[i]*118,Math.max(mid-69*k,y),'#ff727e',true)}
  const lp=live?s.lane:1;car(c,62+lp*118,mid+91*k,g.accent,false);
  [0,1,2].forEach(i=>label(c,['左','中','右'][i],62+i*118,mid+131*k,12,'#fff'));
 }else if(g.type==='stack'){
  const ground=mid+115*k; c.fillStyle='#281e35';rounded(c,42,ground,276,16,8);
  const blocks=live?s.blocks:[{x:180,w:125},{x:182,w:118}];
  const layer=(b,y,i)=>{
   c.fillStyle=['#ea8c80','#ffc171','#ffe396','#ffa890','#f9cb70'][i%5];rounded(c,b.x-b.w/2,y,b.w,30,10);
   c.fillStyle='#fff2ba';rounded(c,b.x-b.w/2+4,y+3,b.w-8,6,3);
   c.fillStyle='#543246';circle(c,b.x-9,y+17,2);circle(c,b.x+9,y+17,2);
  };
  blocks.forEach((b,i)=>layer(b,ground-30*(i+1),i));
  const old=blocks.at(-1),x=65+swing(t,2.4)*230;
  if(!s?.ended){c.fillStyle='#fff1ad36';rounded(c,old.x-old.w/2,ground-30*(blocks.length+2),old.w,30,8);layer({x,w:old.w},ground-30*(blocks.length+2),blocks.length)}
 }else if(g.type==='ring'){
  const cy=mid+10*k,r=74;
  [101,90,74,43].forEach((r,i)=>{c.strokeStyle=i===2?'#a4e5ee':'#3b6387';c.lineWidth=i===2?3:1;c.beginPath();c.arc(180,cy,r,0,7);c.stroke()});
  c.lineWidth=11;c.strokeStyle=g.accent;c.lineCap='round';c.beginPath();c.arc(180,cy,r,Math.PI*2*.66,Math.PI*2*.86);c.stroke();
  const a=ring(t)*Math.PI*2;c.fillStyle='#fff';c.shadowColor=g.accent;c.shadowBlur=20;circle(c,180+r*Math.cos(a),cy+r*Math.sin(a),8);c.shadowBlur=0;label(c,'经过亮区时点击',180,cy+6,14);
 }else if(g.type==='hoop'){
  const gy=mid+79*k;
  c.fillStyle='#a55879';for(let i=0;i<9;i++){const ht=21+(i*37)%58;rounded(c,i*44,gy-ht,30,ht+40,3)}
  c.fillStyle='#ffe8e6';rounded(c,240,mid-64*k,63,43,7);c.fillStyle='#c26573';rounded(c,254,mid-48*k,29,23,4);
  c.strokeStyle='#fc825e';c.lineWidth=5;c.beginPath();c.ellipse(252,mid-19*k,24,6,0,0,7);c.stroke();
  c.fillStyle='#ff9d63';let bx=92,by=mid+38*k;
  if(live&&s.age-s.last<.57){const p=(s.age-s.last)/.57;bx+=p*(s.flashed?110:160);by-=Math.sin(p*Math.PI)*110+(s.flashed?14:52)*p}
  circle(c,bx,by,17);c.strokeStyle='#713d4c';c.lineWidth=2;c.beginPath();c.ellipse(bx,by,7,16,-.5,0,7);c.stroke();
  c.fillStyle='#1e1d33';rounded(c,55,gy+21*k,250,16,8);c.fillStyle=g.accent;rounded(c,55+.57*250,gy+21*k,.23*250,16,5);c.fillStyle='#fff';circle(c,55+swing(t,2.15)*250,gy+29*k,7);
 }else if(g.type==='tap'){
  const cy=mid+6*k;for(let i=0;i<3;i++){const x=i*119+60;c.fillStyle='#7c5a9c';rounded(c,x-45,cy-60,90,122,22);c.fillStyle='#211b40';rounded(c,x-38,cy-51,76,99,17);label(c,String(i+1),x,cy+85,13)}
  const x=60+ghost(t)*119,bob=Math.sin(t*9)*4;c.fillStyle=g.accent;circle(c,x,cy+bob,26);rounded(c,x-26,cy+bob,52,27,7);c.fillStyle='#251b40';circle(c,x-8,cy+bob-4,3);circle(c,x+8,cy+bob-4,3);
 }else{
  const cy=mid-8*k;
  label(c,'目标',180,cy-57,12);
  [1,2,0].forEach((v,i)=>{c.fillStyle=colors[v];rounded(c,37+i*119,cy-46,46,29,9);label(c,String(v+1),60+i*119,cy-26,13,'#17202f')});
  (live?s.tiles:[0,1,2]).forEach((v,i)=>{const x=60+i*119;c.fillStyle='#24304f';rounded(c,x-46,cy+11,92,89,17);c.fillStyle=colors[v];circle(c,x,cy+55,28);label(c,String(v+1),x,cy+63,23,'#17202f',850)});
 }
 if(showDemoInput){
  const cue=demoTouch(g,s,h);
  if(cue){
   const p=cue.progress, r=10+24*p;
   c.save();
   c.globalAlpha=(1-p)*.86;c.fillStyle='#101520';circle(c,cue.x,cue.y,8);
   c.strokeStyle='#0c1220';c.lineWidth=5;c.beginPath();c.arc(cue.x,cue.y,r,0,Math.PI*2);c.stroke();
   c.strokeStyle='#fff';c.lineWidth=2.4;c.stroke();
   c.globalAlpha=(1-p)*.95;c.fillStyle=g.accent;circle(c,cue.x,cue.y,4);
   c.restore();
  }
 }
 c.restore();
}

// The preview uses the same rules as a player. No scores are counted until takeover.
export function demoAdvance(g,s,dt){
 tick(g,s,dt);
 if(s.ended) return;
 const next=s.age-(s.botLast??0);
 let x=-1;
 if(g.series){
  if(next>(g.untimed?(g.type==='depot'?.32:.53):g.type==='merge'&&g.level===1&&s.c.selected>=0?1.55:g.type==='light'?.57:.68)){
   const p=plan(g,s);
   if(p){s.botTouch={at:s.age,index:p.index};move(g,s,p.index);s.botLast=s.age}
  }
  return;
 }
 if(g.type==='dodge'){
  const n=s.checked, arrives=.93+n*1.28-s.age;
  if(arrives<.43&&road[n]===s.lane)x=((s.lane+1)%3+.5)*120;
 }else if(g.type==='stack'&&next>.8){
  if(Math.abs(65+swing(s.phase,2.4)*230-s.blocks.at(-1).x)<19)x=180;
 }else if(g.type==='ring'&&next>.8){
  if(ring(s.phase)>.70&&ring(s.phase)<.83)x=180;
 }else if(g.type==='hoop'&&next>.9){
  const a=swing(s.phase,2.15);if(a>.59&&a<.76)x=180;
 }else if(g.type==='tap'&&next>.76){
  x=(ghost(s.phase)+.5)*120;
 }else if(g.type==='switch'&&next>.8){
  const i=s.tiles.findIndex((v,j)=>v!==[1,2,0][j]);if(i>=0)x=(i+.5)*120;
 }
 if(x>=0){s.botTouch={at:s.age,x,phase:s.phase,depth:s.blocks.length};act(g,s,x,false);s.botLast=s.age}
}
export function takeover(g,demo,restart=false){
 if(restart||!demo||demo.ended)return player(g);
 const s={...demo,last:-20,feedback:''};
 delete s.botLast;delete s.demoDone;delete s.botTouch;delete s.routeCache;
 if(demo.c)s.c=JSON.parse(JSON.stringify(demo.c));
 s.blocks=demo.blocks.map(b=>({...b}));s.tiles=demo.tiles.slice();
 return s;
}

export function demoTouch(g,s,h){
 const tap=s?.botTouch;if(!tap)return null;
 const age=s.age-tap.at+(s.demoDone||0),duration=.66;
 if(age<0||age>=duration)return null;
 if(g.series)return {...marker(g,tap,h),progress:age/duration};
 const mid=h*.45,k=clamp(h/500,.8,1.4);
 const col=lane(tap.x);let x=180,y=mid;
 switch(g.type){
  case 'dodge': x=62+col*118;y=mid+131*k;break;
  case 'stack': x=65+swing(tap.phase,2.4)*230;y=mid+115*k-30*(tap.depth+2)+15;break;
  case 'ring': {const a=ring(tap.phase)*Math.PI*2;x=180+74*Math.cos(a);y=mid+10*k+74*Math.sin(a);break}
  case 'hoop': x=55+swing(tap.phase,2.15)*250;y=mid+100*k+8;break;
  case 'tap': x=60+col*119;y=mid+6*k+Math.sin(tap.phase*9)*4;break;
  case 'switch': x=60+col*119;y=mid-8*k+55;break;
 }
 return {x,y,progress:age/duration};
}
