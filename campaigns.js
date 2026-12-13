import {strategyBooks,strategyFresh,strategyHit,strategyMove,strategyPlan,strategyMarker,drawStrategy} from './strategy.js';
import {mergeBook,mergeFresh,mergeHit,mergeMove,mergePlan,mergeMarker,drawMerge} from './merge.js';
// Original PlayPop levels; the data and artwork are not taken from the referenced games.
const books=[...strategyBooks,mergeBook,
 {id:'cargo',type:'cargo',name:'云端收纳',en:'CLOUD SORT',tag:'三消整理',author:'soft',accent:'#ffcc91',bg:'#36203f',icon:'✦',hook:'点每列最底下一格取货，同类凑 3 个会清空；托盘满就失败。',levels:[
 ['先收哪一箱',{rows:['AAA','CBB','ACC','ABA'],cap:5}],
 ['交叉堆栈',{rows:['ABAB','CDABA','BBCD','ACDAB'],cap:5}],
 ['收纳风暴',{rows:['BACD','CADB','BDCA','DCAB','ABCD','CBDA'],cap:5}],
 ['闭店前五分钟',{rows:['CBDA','BAAC','DDBB','CACD','DACB','BDCA'],cap:5}]
 ]},
 {id:'port',type:'port',name:'星港清道',en:'ORBIT EXIT',tag:'路径解谜',author:'orbit',accent:'#83f3df',bg:'#122d43',icon:'↗',hook:'点击舱体，沿箭头疏散。路线被挡时，先移走别的舱。',levels:[
 ['四向登机',{board:['>>..','..^^','.v..','.v<<']}],
 ['交叉泊位',{board:['v..>','v.<^','.<<.','.v<.']}],
 ['外环拥堵',{board:['<.<.','.^<<','<vv^','>.v.'],miss:3}],
 ['午夜撤离',{board:['.>v^','<.>.','.>>^','<<vv'],miss:2}]
 ]},
 {id:'light',type:'light',name:'灯塔守夜',en:'LIGHT WATCH',tag:'微型塔防',author:'neon',accent:'#cceaff',bg:'#142b3d',icon:'◆',hook:'点航道投放电池，让塔的火力达到敌人数字；电量有限，别乱放。',action:'部署',levels:[
 ['第一束灯',{waves:[[2,0,1],[0,2,1]],fuel:6}],
 ['双面来袭',{waves:[[0,2,2],[3,0,1],[1,2,0]],fuel:11}],
 ['潮汐三连',{waves:[[2,1,2],[0,3,0],[3,0,2]],fuel:13}],
 ['最后一盏塔',{waves:[[2,1,2],[3,0,2],[0,3,2],[2,2,2]],fuel:21}]
 ]}
];
const bound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const collections=books.map(({levels,...b})=>({...b,count:levels.length}));
export const campaignLevels=Array.from({length:Math.max(...books.map(b=>b.levels.length))},(_,i)=>books.filter(b=>b.levels[i]).map(({levels,...b})=>{
 const [subtitle,rules]=levels[i];return {...b,id:b.id+'-'+(i+1),series:b.id,level:i+1,total:levels.length,subtitle,rules,goal:rules.goal??(b.type==='cargo'?rules.rows.join('').length:b.type==='port'?rules.board.join('').replaceAll('.','').length:b.type==='merge'?rules.orders.length:rules.waves.length),limit:b.type==='light'?40:90};
})).flat();
export function fresh(g){
 if(g.untimed)return strategyFresh(g);
 if(g.type==='merge')return mergeFresh(g);
 if(g.type==='cargo')return {rows:g.rules.rows.map(s=>[...s]),tray:[]};
 if(g.type==='port')return {board:g.rules.board.join('').split(''),mistakes:0};
 return {power:[0,0,0],fuel:g.rules.fuel,wave:0,waveAge:0,hp:1};
}
const vector={'<':[-1,0],'>':[1,0],'^':[0,-1],v:[0,1]};
export function clearPath(board,i){
 const dir=vector[board[i]];if(!dir)return false;
 const [dx,dy]=dir;
 for(let x=i%4+dx,y=(i>>2)+dy;x>=0&&x<4&&y>=0&&y<4;x+=dx,y+=dy)
  if(board[y*4+x]!=='.')return false;
 return true;
}
export function cargoPick(rows,tray,col){
 if(!rows[col]?.length)return null;
 const rr=rows.map(r=>r.slice()),t=tray.slice(),v=rr[col].pop();
 t.push(v);
 if(t.filter(x=>x===v).length===3)return {rows:rr,tray:t.filter(x=>x!==v),cleared:3};
 return {rows:rr,tray:t,cleared:0};
}
function cargoRoute(rows,tray,cap,memo){
 if(rows.every(r=>r.length===0))return [];
 const k=rows.map(r=>r.join('')).join('/')+'|'+tray.slice().sort().join('');
 if(memo.has(k))return memo.get(k);
 for(let i=0;i<rows.length;i++){
  const q=cargoPick(rows,tray,i);if(!q||q.tray.length>=cap)continue;
  const rest=cargoRoute(q.rows,q.tray,cap,memo);
  if(rest!==null){const path=[i,...rest];memo.set(k,path);return path}
 }
 memo.set(k,null);return null;
}
export function layout(g,h){
 const step=g.type==='port'?55:g.type==='cargo'?Math.min(58,300/g.rules.rows.length):96;
 const n=g.type==='port'?4:g.type==='cargo'?g.rules.rows.length:3;
 return {step,n,left:(360-n*step)/2,top:h*.45-(g.type==='port'?110:g.type==='cargo'?65:80)};
}
export function campaignAct(g,s,x,y,h,keyboard=false){
 if(g.untimed)return strategyHit(g,s,x,y,h,keyboard);
 if(g.type==='merge'){mergeHit(g,s,x,y,h,keyboard);return}
 const L=layout(g,h),col=Math.floor((x-L.left)/L.step);
 let j=col;
 if(g.type==='port'){
  const row=Math.floor((y-L.top)/L.step);j=(keyboard?s.c.board.findIndex((_,i)=>clearPath(s.c.board,i)):row*4+col);
  if(!keyboard&&(row<0||row>3||col<0||col>3))return;
 }else if(keyboard){
  j=g.type==='cargo'?(plan(g,s)?.index??-1):s.c.power.findIndex((v,i)=>v<g.rules.waves[s.c.wave][i]);
 }else if(col<0||col>=L.n||y<L.top-15||y>L.top+260)return;
 move(g,s,j);
}
export function move(g,s,j){
 if(g.untimed)return strategyMove(g,s,j);
 if(g.type==='merge'){mergeMove(g,s,j);return}
 if(s.ended||j<0)return;
 const c=s.c;
 if(g.type==='port'){
  if(c.board[j]==='.'||!vector[c.board[j]])return;
  if(!clearPath(c.board,j)){
   c.mistakes++;s.feedback=g.rules.miss?'路线被挡 · '+Math.max(0,g.rules.miss-c.mistakes)+' 次容错':'路线被挡住了';
   s.last=s.age;if(g.rules.miss&&c.mistakes>=g.rules.miss)s.ended='lose';return;
  }
  c.board[j]='.';s.points++;s.feedback='通道放行';
 }else if(g.type==='cargo'){
  const n=cargoPick(c.rows,c.tray,j);if(!n)return;
  c.rows=n.rows;c.tray=n.tray;s.points+=n.cleared;s.feedback=n.cleared?'整理好一组！':'已放进托盘';
  if(n.tray.length>=g.rules.cap){s.feedback='托盘已满';s.ended='lose'}
 }else{
  if(j>2||c.fuel===0)return;
  c.fuel--;c.power[j]++;s.feedback='已给航道 '+(j+1)+' 充能';
 }
 s.last=s.age;
 if(s.points===g.goal&&!s.ended)s.ended='win';
}
export function campaignTick(g,s,dt){
 if(g.type!=='light'||s.ended)return;
 const c=s.c;c.waveAge+=dt;
 if(c.waveAge<4.2)return;
 const threat=g.rules.waves[c.wave];
 if(threat.some((n,i)=>c.power[i]<n)){
  s.feedback='有航道火力不足';s.last=s.age;s.ended='lose';return;
 }
 c.wave++;c.power=[0,0,0];c.waveAge=0;s.points=c.wave;s.last=s.age;s.feedback='守住一波！';
 if(c.wave===g.rules.waves.length)s.ended='win';
}
export function plan(g,s){
 if(g.untimed)return strategyPlan(g,s);
 if(g.type==='merge')return mergePlan(g,s);
 const c=s.c;let i=-1;
 if(g.type==='cargo'){
  const key=c.rows.map(r=>r.join('')).join('/')+'|'+c.tray.join('');
  if(!s.routeCache||s.routeCache.key!==key)s.routeCache={key,index:cargoRoute(c.rows,c.tray,g.rules.cap,new Map())?.[0]??-1};
  i=s.routeCache.index;
 }else if(g.type==='port')i=c.board.findIndex((_,j)=>clearPath(c.board,j));
 else i=c.power.findIndex((v,j)=>v<g.rules.waves[c.wave][j]);
 return i<0?null:{index:i};
}
export function marker(g,when,h){
 if(g.untimed)return strategyMarker(g,when.index,h);
 if(g.type==='merge')return mergeMarker(when.index,h);
 const {step,left,top}=layout(g,h),i=when.index;
 if(g.type==='port')return {x:left+(i%4+.5)*step,y:top+((i>>2)+.5)*step};
 if(g.type==='cargo')return {x:left+(i+.5)*step,y:top+4*37+3};
 return {x:left+(i+.5)*step,y:top+154};
}
export function campaignDraw(c,g,s,h,paint){
 if(g.untimed)return drawStrategy(c,g,s,h,paint);
 if(g.untimed)return drawStrategy(c,g,s,h,paint);
 if(g.type==='merge'){drawMerge(c,g,s,h,paint);return}
 const {round,label,dot}=paint, a=s.c;
 const {step,n,left,top}=layout(g,h);
 const pal={A:'#fed38c',B:'#fda2b1',C:'#92ecd6',D:'#b6b0ff'}, glyph={A:'✦',B:'●',C:'◆',D:'▲'};
 if(g.type==='cargo'){
  for(let i=0;i<n;i++){
   const x=left+i*step;c.fillStyle='#1e1b34';round(c,x+3,top,step-6,166,13);
   a.rows[i].forEach((v,j)=>{
    const yy=top+126-(a.rows[i].length-1-j)*37,front=j===a.rows[i].length-1;
    c.fillStyle=pal[v];c.globalAlpha=front?1:.74;round(c,x+5,yy,step-10,31,7);c.globalAlpha=1;
    label(c,glyph[v],x+step*.5,yy+22,17,'#24203b');
   });
  }
  const unit=40,x0=(360-g.rules.cap*unit)/2,yy=top+191;
  for(let i=0;i<g.rules.cap;i++){
   const v=a.tray[i];c.fillStyle=v?pal[v]:'#19182e';round(c,x0+i*unit+2,yy,36,33,8);
   if(v)label(c,glyph[v],x0+i*unit+20,yy+23,17,'#24203b');
  }
  label(c,'托盘 '+a.tray.length+' / '+g.rules.cap,180,yy+52,12);
 }else if(g.type==='port'){
  const arrows={'<':'←','>':'→','^':'↑',v:'↓'};
  a.board.forEach((v,i)=>{
   const x=left+(i%4)*step,y=top+(i>>2)*step;c.fillStyle=v==='.'?'#153249':clearPath(a.board,i)?'#8cf5dc':'#4c7195';
   round(c,x+3,y+3,step-6,step-6,11);
   if(v!=='.')label(c,arrows[v],x+step*.5,y+step*.66,22,v!=='.'&&clearPath(a.board,i)?'#16363b':'#fff');
  });
 }else{
  const w=g.rules.waves[Math.min(a.wave,g.rules.waves.length-1)];
  for(let i=0;i<3;i++){
   const x=left+i*step,xx=x+step*.5;
   c.fillStyle='#153853';round(c,x+5,top,step-10,183,17);
   const enemyY=top+35+Math.min(1,a.waveAge/4.2)*88;
   if(w[i]){c.fillStyle=a.power[i]>=w[i]?'#92ecd6':'#f39db1';dot(c,xx,enemyY,17);label(c,''+w[i],xx,enemyY+6,16,'#142638')}
   c.fillStyle='#94c1ed';round(c,x+13,top+134,step-26,43,10);
   label(c,'⚡ '+a.power[i],xx,top+161,16,'#142638');
  }
  label(c,'剩余电池 '+a.fuel+'   ·   '+Math.ceil(Math.max(0,4.2-a.waveAge))+' 秒后抵达',180,top+209,13);
 }
}
