import assert from 'node:assert/strict';
import {games,creators,player,tick,act,ghost} from './games.js';
assert.equal(games.length,6);assert.equal(new Set(games.map(g=>g.id)).size,6);
assert.equal(Object.keys(creators).length,3);
for(const g of games){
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
for(const game of games){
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
