const warehouse=[
 ['双箱交接',['######','#_.__#','#_$_##','#__$@#','#___.#','######']],
 ['回头泊位',['#######','#.#__.#','#_#$@_#','#____$#','#_____#','#_##__#','#######']],
 ['三箱错位',['#######','#.___.#','#____##','#_$#_##','#$$__@#','#____.#','#######']],
 ['分流港湾',['########','#______#','#_#.$#.#','#______#','#.___#_#','#@$__$_#','##_#___#','########']],
 ['冷库调度',['########','#____#_#','##_$_$_#','##@##__#','##_._._#','#_$__._#','#______#','########']]
];
export const strategyBooks=[
 {id:'depot',type:'depot',name:'极地仓库',en:'POLAR DEPOT',tag:'推箱策略',author:'orbit',accent:'#9cf2e2',bg:'#112e3f',icon:'▣',untimed:true,hook:'点角色相邻格移动。箱子只能推，不能拉；把它们全部送到标★的泊位。',levels:warehouse.map(([title,rows])=>[title,{rows,goal:rows.join('').split('.').length-1}])},
 {id:'circuit',type:'circuit',name:'停电街区',en:'AFTER DARK',tag:'联动逻辑',author:'neon',accent:'#ffc76f',bg:'#252949',icon:'✦',untimed:true,hook:'点击一格，会翻转它和上下左右。目标是让整条街的灯全部熄灭。',levels:[
  ['三街断电',{n:3,press:[0,4,8]}],
  ['东侧电网',{n:4,press:[1,2,3,7,10,12,14]}],
  ['夜间检修',{n:5,press:[0,3,6,7,9,11,14,16,19,21,23]}],
  ['跨区联动',{n:5,press:[2,3,6,7,8,9,10,12,13,16,17,18,20,23,24]}],
  ['全城熄灯',{n:6,press:[0,1,4,5,7,8,9,11,13,15,17,18,19,21,22,25,27,30,32,35]}]
 ].map(([title,r])=>[title,{...r,goal:r.n**2}])}
];
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
function near(i,n,dx,dy){
 const x=i%n+dx,y=Math.floor(i/n)+dy;
 return x>=0&&x<n&&y>=0&&y<n?y*n+x:-1;
}
const lookup=new WeakMap();
function board(g){
 if(!lookup.has(g.rules)){
  const chars=[...g.rules.rows.join('')],n=g.rules.rows.length;
  lookup.set(g.rules,{n,walls:chars.map(x=>x==='#'),goals:chars.map(x=>x==='.'),pos:chars.indexOf('@'),boxes:chars.flatMap((x,i)=>x==='$'?[i]:[])});
 }
 return lookup.get(g.rules);
}
function slide(b,p,boxes,i){
 if(i<0||i>=b.n*b.n||b.walls[i])return null;
 const dx=i%b.n-p%b.n,dy=Math.floor(i/b.n)-Math.floor(p/b.n);
 if(Math.abs(dx)+Math.abs(dy)!==1)return null;
 if(!boxes.includes(i))return boxes;
 const z=near(i,b.n,dx,dy);
 if(z<0||b.walls[z]||boxes.includes(z))return null;
 return boxes.map(x=>x===i?z:x).sort((a,b)=>a-b);
}
export function solveDepot(g,p,boxes){
 const b=board(g);p??=b.pos;boxes??=b.boxes;
 const q=[{p,boxes,parent:-1}],key=(p,a)=>p+':'+a.join(','),seen=new Set([key(p,boxes)]);
 for(let j=0;j<q.length;j++){
  const s=q[j];
  if(s.boxes.every(x=>b.goals[x])){
   const route=[];let i=j;
   while(q[i].parent!==-1){route.push(q[i].p);i=q[i].parent}
   return route.reverse();
  }
  for(const [dx,dy] of dirs){
   const pos=near(s.p,b.n,dx,dy),next=slide(b,s.p,s.boxes,pos);
   if(!next)continue;
   if(next!==s.boxes){
    const z=near(pos,b.n,dx,dy);
    const wall=(a,c)=>{const q=near(z,b.n,a,c);return q<0||b.walls[q]};
    if(!b.goals[z]&&(wall(1,0)||wall(-1,0))&&(wall(0,1)||wall(0,-1)))continue;
   }
   const id=key(pos,next);if(seen.has(id))continue;
   seen.add(id);q.push({p:pos,boxes:next,parent:j});
  }
 }
 return null;
}
function pulse(rows,n,i){
 const y=Math.floor(i/n),x=i%n,bit=1<<x;
 rows[y]^=(bit|(bit>>1)|(bit<<1))&((1<<n)-1);
 if(y>0)rows[y-1]^=bit;if(y+1<n)rows[y+1]^=bit;
}
export function solveCircuit(rows,n){
 let best=null;
 for(let first=0;first<(1<<n);first++){
  const q=rows.slice(),route=[];
  for(let y=0;y<n;y++){
   const mask=y?q[y-1]:first;
   for(let x=0;x<n;x++)if(mask&(1<<x)){const i=y*n+x;pulse(q,n,i);route.push(i)}
  }
  if(!q[n-1]&&(!best||route.length<best.length))best=route;
 }
 return best;
}
const lit=r=>r.reduce((sum,m)=>sum+m.toString(2).replaceAll('0','').length,0);
export function strategyFresh(g){
 if(g.type==='depot'){
  const b=board(g);return {pos:b.pos,boxes:b.boxes.slice(),moves:0,history:[]};
 }
 const {n,press}=g.rules,rows=Array(n).fill(0);
 for(const i of press)pulse(rows,n,i);
 return {rows,moves:0,history:[]};
}
export function strategyPoints(g,s){
 return g.type==='depot'?s.c.boxes.filter(x=>board(g).goals[x]).length:g.goal-lit(s.c.rows);
}
export function strategyMove(g,s,i){
 if(s.ended||i<0)return;
 const c=s.c;
 if(g.type==='depot'){
  const b=board(g),next=slide(b,c.pos,c.boxes,i);
  if(!next){s.last=s.age;s.feedback='只能走一步，箱子后面要有空格';return}
  c.history.push([c.pos,c.boxes]);c.pos=i;c.boxes=next;
  s.feedback=next!==c.history.at(-1)[1]?'箱子已移动':'';
 }else{
  const n=g.rules.n;if(i>=n*n)return;c.history.push(i);pulse(c.rows,n,i);s.feedback='';
 }
 c.moves++;s.points=strategyPoints(g,s);s.last=s.age;if(s.points===g.goal)s.ended='win';
}
export function strategyUndo(g,s){
 const c=s.c;if(!c.history.length||s.ended)return false;
 const prev=c.history.pop();
 if(g.type==='depot')[c.pos,c.boxes]=prev;else pulse(c.rows,g.rules.n,prev);
 c.moves--;s.points=strategyPoints(g,s);s.last=s.age;s.feedback='已撤销一步';return true;
}
function grid(g,h){
 const n=g.rules.n??g.rules.rows.length;
 const step=Math.max(23,Math.min(46,264/n,(h-260)/n)),size=n*step;
 return {n,step,size,x:(360-size)/2,y:Math.max(113,Math.min(h*.48-size/2,h-135-size))};
}
export function strategyMarker(g,i,h){
 const {n,step,x,y}=grid(g,h);return {x:x+(i%n+.5)*step,y:y+(Math.floor(i/n)+.5)*step};
}
export function strategyHit(g,s,x,y,h,keyboard){
 if(keyboard){if(g.type==='circuit')strategyMove(g,s,s.cursor??0);return}
 const l=grid(g,h),col=Math.floor((x-l.x)/l.step),row=Math.floor((y-l.y)/l.step);
 if(col>=0&&col<l.n&&row>=0&&row<l.n)strategyMove(g,s,row*l.n+col);
}
export function strategyKeys(g,s,key){
 const d={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]}[key];
 if(g.type==='depot'&&d){strategyMove(g,s,near(s.c.pos,board(g).n,...d));return}
 if(g.type==='circuit'){
  if(key===' '){strategyMove(g,s,s.cursor??0);return}
  if(d){const at=near(s.cursor??0,g.rules.n,...d);if(at>=0)s.cursor=at;}
 }
}
const demoRoutes=new WeakMap();
export function strategyPlan(g,s){
 if(!demoRoutes.has(g.rules)){
  const c=strategyFresh(g);
  demoRoutes.set(g.rules,g.type==='depot'?solveDepot(g):solveCircuit(c.rows,g.rules.n));
 }
 const index=demoRoutes.get(g.rules)?.[s.c.moves];
 return index===undefined?null:{index};
}
export function drawStrategy(c,g,s,h,{round,label,dot}){
 const a=s.c,L=grid(g,h),{n,step,size,x,y}=L;
 c.fillStyle='#090f20';round(c,x-9,y-9,size+18,size+18,18);
 label(c,g.en,180,y-18,11,g.accent,850);
 const b=g.type==='depot'?board(g):null;
 for(let i=0;i<n*n;i++){
  const xx=x+i%n*step,yy=y+Math.floor(i/n)*step;
  if(b){
   const wall=b.walls[i],goal=b.goals[i],box=a.boxes.includes(i),human=a.pos===i;
   const reachable=!wall&&slide(b,a.pos,a.boxes,i)!==null;
   c.fillStyle=wall?'#36566d':reachable?'#32576b':'#203747';round(c,xx+1,yy+1,step-2,step-2,4);
   if(wall){c.fillStyle='#4b6d82';round(c,xx+3,yy+4,step-6,3,2);continue}
   if(goal)label(c,'★',xx+step/2,yy+step*.68,step*.58,'#95f1d1',900);
   if(box){
    c.fillStyle=goal?'#91eed0':'#ffd199';round(c,xx+3,yy+3,step-6,step-6,6);
    label(c,goal?'✓':'▤',xx+step/2,yy+step*.69,step*.57,'#253c48',850);
   }
   if(human){
    c.fillStyle='#e9f7ff';dot(c,xx+step/2,yy+step/2,step*.36);
    label(c,'●',xx+step/2,yy+step*.62,step*.37,'#315168',900);
   }
  }else{
   const on=(a.rows[Math.floor(i/n)]&(1<<(i%n)))!==0;
   c.fillStyle=i===s.cursor?'#f6f5ff':on?'#ffd082':'#3c4969';round(c,xx+2,yy+2,step-4,step-4,7);
   label(c,on?'✦':'·',xx+step/2,yy+step*.68,step*.58,on?'#6a4020':'#c1d1f6',850);
  }
 }
}
