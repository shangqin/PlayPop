// Original two-to-one crafting with ordered deliveries and a finite supply.
const items={
 a:['面团','●','#f7e2b2'],b:['饼干','✿','#ffc387'],c:['小蛋糕','▲','#ffa6b8'],d:['甜点礼盒','◆','#ec91cf'],
 e:['茶叶','✦','#a8e9a4'],f:['茶包','◇','#83efc7'],g:['果茶','⬟','#89daff'],h:['茶礼盒','▣','#afa6ff']
};
const names=Object.keys(items), next={a:'b',b:'c',c:'d',e:'f',f:'g',g:'h'};
export const mergeBook={id:'dessert',type:'merge',name:'甜点邮局',en:'SWEET POST',tag:'二合订单',author:'soft',accent:'#ffd38e',bg:'#3b2647',icon:'✿',hook:'点两个相同食材合成。点上方交货，点下方补货。按顺序完成订单。',levels:[
 ['两块面团',{open:8,board:'aa',queue:'',orders:'b',steps:4}],
 ['烤出第一块蛋糕',{open:8,board:'aba',queue:'aab',orders:'bc',steps:9}],
 ['下午茶拼单',{open:7,board:'aeb',queue:'eaae',orders:'fc',steps:10}],
 ['货架快满了',{open:5,board:'aabef',queue:'eaaeab',orders:'bfc',steps:10}],
 ['双线赶工',{open:6,board:'eefgaa',queue:'eefgb',orders:'gbh',steps:11}],
 ['末班邮车',{open:6,board:'abaeec',queue:'bcefeea',orders:'cfdg',steps:14}]
]};
const slots=[0,1,2,3,4,5,6,7,8,9,10,11];
export function mergeFresh(g){
 const {open,board,steps}=g.rules;
 return {board:slots.map(i=>i<open?(board[i]??''):'#'),order:0,cursor:0,steps,selected:-1};
}
function hint(s,msg){s.feedback=msg;s.last=s.age}
export function mergeMove(g,s,i){
 if(s.ended||!Number.isInteger(i))return;
 const c=s.c,{orders,queue}=g.rules;
 const want=orders[c.order];
 if(i===-2){
  const x=c.board.indexOf(want);
  if(x<0){hint(s,'还没有'+items[want][0]);return}
  c.board[x]='';c.order++;s.points=c.order;c.selected=-1;c.steps--;
  hint(s,'已寄出：'+items[want][0]);
  if(c.order===orders.length){s.ended='win';return}
 }else if(i===-1){
  const x=c.board.indexOf(''),v=queue[c.cursor];
  if(!v){hint(s,'备用食材已用完');return}
  if(x<0){hint(s,'格子满了，先合成或交货');return}
  c.board[x]=v;c.cursor++;c.selected=-1;c.steps--;hint(s,'补货：'+items[v][0]);
 }else{
  const v=c.board[i];if(!items[v])return;
  if(c.selected===i){c.selected=-1;return}
  if(c.selected<0||c.board[c.selected]!==v){c.selected=i;hint(s,'再选一个同类'+items[v][0]);return}
  const up=next[v];
  if(!up){c.selected=i;hint(s,'这是该路线的最高级');return}
  c.board[c.selected]='';c.board[i]=up;c.selected=-1;c.steps--;hint(s,'合成：'+items[up][0]);
 }
 if(c.steps===0){s.ended='lose';hint(s,'操作次数用完了')}
}
function stateKey(inv,cursor,order){return inv.join(',')+'|'+cursor+'|'+order}
export function solveMerge(g,c=mergeFresh(g)){
 const {queue,orders,open}=g.rules;
 const k0=names.map(n=>c.board.filter(x=>x===n).length),seen=new Set([stateKey(k0,c.cursor,c.order)]);
 const q=[{inv:k0,cursor:c.cursor,order:c.order,d:0,first:null}];
 for(let at=0;at<q.length;at++){
  const n=q[at];
  if(n.order===orders.length)return {steps:n.d,first:n.first};
  if(n.d>=c.steps)continue;
  function push(inv,cursor,order,a){
   const k=stateKey(inv,cursor,order);
   if(!seen.has(k)){seen.add(k);q.push({inv,cursor,order,d:n.d+1,first:n.first??a})}
  }
  const want=names.indexOf(orders[n.order]);
  if(n.inv[want]>0){const inv=n.inv.slice();inv[want]--;push(inv,n.cursor,n.order+1,{kind:'ship'})}
  if(n.cursor<queue.length&&n.inv.reduce((a,b)=>a+b,0)<open){
   const inv=n.inv.slice();inv[names.indexOf(queue[n.cursor])]++;push(inv,n.cursor+1,n.order,{kind:'draw'});
  }
  names.forEach((v,i)=>{
   if(!next[v]||n.inv[i]<2)return;
   const inv=n.inv.slice();inv[i]-=2;inv[names.indexOf(next[v])]++;push(inv,n.cursor,n.order,{kind:'merge',v});
  });
 }
 return null;
}
export function mergePlan(g,s){
 const c=s.c,k=c.board.join(',')+'|'+c.cursor+'|'+c.order+'|'+c.steps;
 if(s.routeCache?.key!==k)s.routeCache={key:k,first:solveMerge(g,c)?.first};
 const f=s.routeCache.first;
 if(!f)return null;
 if(f.kind==='ship')return {index:-2};
 if(f.kind==='draw')return {index:-1};
 return {index:c.board.findIndex((v,i)=>v===f.v&&i!==c.selected)};
}
export function mergeLayout(h){
 const top=Math.max(116,h*.43-70);
 return {x:48,top,step:66,order:top-52,supply:top+201};
}
export function mergeHit(g,s,x,y,h,keyboard){
 if(keyboard){const p=mergePlan(g,s);if(p)mergeMove(g,s,p.index);return}
 const l=mergeLayout(h),col=Math.floor((x-l.x)/l.step),row=Math.floor((y-l.top)/l.step);
 if(x>=l.x&&x<l.x+264&&y>=l.order-6&&y<=l.order+43){mergeMove(g,s,-2);return}
 if(x>=l.x&&x<l.x+264&&y>=l.supply&&y<=l.supply+44){mergeMove(g,s,-1);return}
 if(col>=0&&col<4&&row>=0&&row<3){
  const i=row*4+col;
  if(s.justHanded&&s.c.selected===i)return;
  mergeMove(g,s,i);
 }
}
export function mergeMarker(i,h){
 const l=mergeLayout(h);
 if(i===-2)return {x:252,y:l.order+20};
 if(i===-1)return {x:180,y:l.supply+21};
 return {x:l.x+(i%4+.5)*l.step,y:l.top+((i>>2)+.5)*l.step};
}
export function drawMerge(c,g,s,h,{round,label,dot}){
 const {board,order,cursor,steps,selected}=s.c;
 const {x,top,step,order:ticket,supply}=mergeLayout(h);
 const want=g.rules.orders[order], ready=board.includes(want);
 c.fillStyle='#fff1d7';round(c,48,ticket,264,43,13);
 const line=want?'订单 '+(order+1)+' / '+g.goal+' · '+items[want][0]:'全部订单已寄出';
 label(c,line,127,ticket+27,13,'#432b47');
 c.fillStyle=ready?'#96355e':'#c0a4b2';round(c,207,ticket+7,96,29,9);
 label(c,ready?'交货':'待合成',255,ticket+27,13,'#fff');
 board.forEach((v,i)=>{
  const xx=x+(i%4)*step, yy=top+(i>>2)*step;
  c.fillStyle=i===selected?'#fff5d0':v==='#'?'#2d203e':'#513653';round(c,xx+4,yy+4,step-8,step-8,12);
  const item=items[v];
  if(!item){label(c,v==='#'?'·':'＋',xx+33,yy+38,v==='#'?19:13,'#916983');return}
  c.fillStyle=item[2];dot(c,xx+33,yy+27,17);
  label(c,item[1],xx+33,yy+34,18,'#4e2c48',850);
  label(c,item[0],xx+33,yy+54,10,i===selected?'#472640':'#fff0dc');
 });
 const ingredient=g.rules.queue[cursor];
 c.fillStyle=ingredient?'#643b69':'#4a334e';round(c,48,supply,264,43,12);
 label(c,ingredient?'＋ 补货 · '+items[ingredient][0]+'（剩 '+(g.rules.queue.length-cursor)+'）':'没有备用食材',180,supply+27,13,ingredient?'#ffe2ad':'#ccacce');
 label(c,'剩余操作 '+steps+' 次',180,supply+60,11,'#f3d1e1');
}
