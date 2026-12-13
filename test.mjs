import assert from 'node:assert/strict';
import {games,creators,player,tick,act,ghost} from './games.js';
assert.equal(games.length,34);assert.equal(new Set(games.map(g=>g.id)).size,34);
const original=games.filter(g=>!g.series);
assert.equal(Object.keys(creators).length,3);
for(const g of original){
 const s=player(g);tick(g,s,g.limit+.2);assert.equal(s.ended,'lose',g.type);
 const w=player(g);const set=()=>{w.age+=.5};
 switch(g.type){
 case 'dodge': for(const [i,x] of [60,180,180,300,180].entries()){act(g,w,x);tick(g,w,i===0?.94:1.28)}break;
 case 'stack': for(let i=0;i<4;i++){w.phase=1.2;set();act(g,w,180)}break;
 case 'ring': for(let i=0;i<3;i++){w.phase=1.24;set();act(g,w,180)}break;
 case 'hoop': for(let i=0;i<3;i++){w.phase=.12;set();act(g,w,180)}break;
 case 'tap': for(let i=0;i<5;i++){w.phase=i*.7;set();act(g,w,60+ghost(w.phase)*120)}break;
 case 'switch': for(const x of [60,180,300])act(g,w,x);break;
 }
 assert.equal(w.ended,'win',g.type);assert.equal(w.points,g.goal,g.type);
}
console.log('6 个游戏通过胜利和失败路径测试。');
const {demoAdvance,takeover}=await import('./games.js');
for(const game of original){
 const bot=player(game);
 for(let i=0;i<50;i++)demoAdvance(game,bot,1/60);
 const hand=takeover(game,bot);
 assert.equal(hand.age,bot.age);assert.equal(hand.points,bot.points);
 assert.deepEqual(hand.tiles,bot.tiles);assert.deepEqual(hand.blocks,bot.blocks);
 assert.notEqual(hand.tiles,bot.tiles);assert.notEqual(hand.blocks,bot.blocks);
 assert.equal(takeover(game,bot,true).age,0);assert.equal(takeover(game,bot,true).points,0);
 for(let i=0;i<1300&&!bot.ended;i++)demoAdvance(game,bot,1/60);
 assert.equal(bot.ended,'win',game.id);
}
console.log('6 局自动试玩通关，接手状态克隆，从头玩清零。');
const {demoTouch,draw}=await import('./games.js');
for(const game of original){
 const s=player(game);
 assert.equal(demoTouch(game,s,680),null);
 for(let f=0;f<1200&&!s.botTouch;f++)demoAdvance(game,s,1/60);
 assert.ok(s.botTouch,game.id);
 for(const height of [530,730]){
  const cue=demoTouch(game,s,height);
  assert.ok(cue.x>0&&cue.x<360&&cue.y>0&&cue.y<height,game.id);
  const seen=[];
  const fn=()=>{};
  const fake=new Proxy({}, {get:(_,p)=>p==='arc'?((...a)=>seen.push(a)):p==='createLinearGradient'?(()=>({addColorStop:fn})):fn});
  draw(fake,game,s,s.phase,true,height,true);
  const yshift=Math.min(18,Math.max(-10,(height-500)*.05));
  // draw uses the same translated coordinate system for the ripple and artwork.
  assert.ok(seen.some(([x,y,r])=>Math.abs(x-cue.x)<.001&&Math.abs(y-cue.y)<.001&&Math.abs(r-10)<.01),game.id+': touch ring'+yshift);
 }
 assert.equal(demoTouch(game,takeover(game,s),700),null);
 s.age+=.7; assert.equal(demoTouch(game,s,700),null);
}
console.log('全部六局：点击位置、触点绘制、接手清除和触点超时测试通过。');
const {layout,collections}=await import('./campaigns.js');
const {sfxScore,trackIds}=await import('./music.js');
assert.equal(collections.length,6);
for(const c of collections)assert.deepEqual(games.filter(g=>g.series===c.id).map(g=>g.level),Array.from({length:c.count},(_,i)=>i+1));
for(const g of games){
 assert.ok(sfxScore(g.type),g.type);
 const s=player(g);
 for(let i=0;i<850&&!s.botTouch&&!s.ended;i++)demoAdvance(g,s,1/60);
 assert.ok(demoTouch(g,s,680),g.id);
 if(g.series){
  const handed=takeover(g,s);assert.equal(handed.points,s.points);assert.deepEqual(handed.c,s.c);assert.notEqual(handed.c,s.c);
  assert.equal(demoTouch(g,handed,680),null);assert.equal(takeover(g,s,true).points,player(g).points);
  const dims=layout(g,680);
  const test=player(g);
  if(g.type==='cargo')act(g,test,dims.left+dims.step/2,false,dims.top+140,680),assert.equal(test.c.tray.length,1);
  if(g.type==='light')act(g,test,dims.left+dims.step/2,false,dims.top+154,680),assert.equal(test.c.power[0],1);
  for(let i=0;i<5500&&!s.ended;i++)demoAdvance(g,s,1/60);
  assert.equal(s.ended,'win',g.id);
 }
}
assert.equal(trackIds.length,12);
console.log('六套合集共 28 关都可通关；自动触点、接手状态和十二个原创配乐定义通过。');
const {solveMerge,mergeLayout}=await import('./merge.js');
const postal=games.filter(g=>g.type==='merge');assert.equal(postal.length,6);
assert.deepEqual(postal.map(g=>solveMerge(g)?.steps),[2,7,7,9,10,14]);
const demo=player(postal[0]), area=mergeLayout(685);
act(postal[0],demo,area.x+30,false,area.top+22,685);assert.equal(demo.c.selected,0);assert.equal(demo.c.steps,4);
act(postal[0],demo,area.x+96,false,area.top+22,685);assert.equal(demo.c.board[1],'b');assert.equal(demo.c.steps,3);
act(postal[0],demo,255,false,area.order+22,685);assert.equal(demo.ended,'win');assert.equal(demo.points,1);
const late=player(postal[5]);tick(postal[5],late,180);assert.equal(late.ended,'');
act(postal[5],late,180,false,area.supply+22,685);assert.equal(late.c.cursor,0);assert.equal(late.c.steps,14);
act(postal[5],late,255,false,area.order+22,685);assert.equal(late.c.order,1);
assert.equal(solveMerge(postal[5],{...late.c,steps:12}),null);
console.log('甜点邮局：六关最短解已验证，坐标操作、满格保护、限步和无倒计时通过。');

const {solveDepot,solveCircuit,strategyMarker,strategyUndo}=await import('./strategy.js');
for(const [type,steps] of Object.entries({depot:[10,17,26,42,59],circuit:[3,7,11,15,20]})){
 const stages=games.filter(g=>g.type===type);
 assert.equal(stages.length,5);
 for(const [i,g] of stages.entries()){
  const s=player(g),route=type==='depot'?solveDepot(g):solveCircuit(s.c.rows,g.rules.n);
  assert.equal(route.length,steps[i]);
  tick(g,s,180);assert.equal(s.ended,'');
  const before=JSON.stringify(s.c);
  for(const target of [-1,route[0]]){const {x,y}=target<0?{x:-10,y:0}:strategyMarker(g,target,605);act(g,s,x,false,y,605)}
  assert.equal(s.c.moves,1);assert.ok(strategyUndo(g,s));
  assert.equal(JSON.stringify(s.c),before);
  for(const target of route){const {x,y}=strategyMarker(g,target,605);act(g,s,x,false,y,605)}
  assert.equal(s.ended,'win');assert.equal(s.c.moves,steps[i]);
 }
}
const takeoverMerge=player(postal[0]), p=mergeLayout(685);
act(postal[0],takeoverMerge,p.x+30,false,p.top+25,685);
const transferred=takeover(postal[0],takeoverMerge);
transferred.justHanded=true;
act(postal[0],transferred,p.x+30,false,p.top+25,685);
assert.equal(transferred.c.selected,0);
delete transferred.justHanded;
act(postal[0],transferred,p.x+30,false,p.top+25,685);
assert.equal(transferred.c.selected,-1);
console.log('10 个策略关卡：最短解、自主操作、无倒计时和撤销测试通过；甜点邮局接手不误取消。');
