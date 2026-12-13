// Original short loops, synthesized locally; no audio files or outside requests.
const songs={
 depot:[98,'triangle',[43,46,41,39],[70,74,77,75,69,74,67,70]],
 circuit:[114,'sine',[45,45,41,43],[69,76,72,79,74,81,72,74]],
 merge:[92,'triangle',[48,52,53,50],[72,76,79,83,81,77,74,77]],
 cargo:[88,'sine',[48,53,55,50],[72,76,79,76,74,77,81,77]],
 port:[108,'triangle',[45,48,43,41],[69,72,76,72,67,71,74,71]],
 light:[122,'triangle',[38,41,36,43],[62,65,69,65,64,67,72,67]],
 dodge:[130,'sawtooth',[40,43,38,45],[64,67,71,74,69,67,62,59]],
 stack:[82,'sine',[48,45,53,55],[72,76,79,84,76,74,79,81]],
 ring:[105,'triangle',[45,41,48,43],[69,76,72,79,74,77,72,76]],
 hoop:[112,'triangle',[43,48,45,50],[67,71,74,76,72,76,79,74]],
 tap:[118,'sine',[47,43,45,50],[71,74,78,74,72,76,79,76]],
 switch:[97,'triangle',[50,46,48,45],[74,77,81,77,72,75,79,75]]
};
export const trackIds=Object.keys(songs);
const hz=n=>440*2**((n-69)/12);
export function sfxScore(id){return songs[id]}
export function createMusic(){
 let ctx,group,timer,track,step=0,next=0,allowed=false,generation=0;
 function stop(){
  ++generation;clearInterval(timer);timer=null;
  if(group&&ctx){
   const old=group;group=null;
   try{old.gain.cancelScheduledValues(ctx.currentTime);old.gain.setTargetAtTime(.0001,ctx.currentTime,.022);setTimeout(()=>old.disconnect(),180)}catch{}
  }
 }
 function note(midi,wave,at,length,volume){
  const o=ctx.createOscillator(),v=ctx.createGain();
  o.type=wave;o.frequency.value=hz(midi);
  v.gain.setValueAtTime(.0001,at);v.gain.exponentialRampToValueAtTime(volume,at+.017);v.gain.exponentialRampToValueAtTime(.0001,at+length);
  o.connect(v);v.connect(group);o.start(at);o.stop(at+length+.02);
 }
 function start(){
  if(!allowed||!track||!ctx||ctx.state!=='running'||document.hidden||timer)return;
  const [bpm,wave,bass,lead]=songs[track]??songs.stack;
  const beat=60/bpm/2;
  group=ctx.createGain();group.gain.value=.29;group.connect(ctx.destination);
  step=0;next=ctx.currentTime+.035;
  const pump=()=>{
   if(!group||ctx.state!=='running')return;
   if(next<ctx.currentTime-.1)next=ctx.currentTime+.03;
   while(next<ctx.currentTime+.17){
    const root=bass[Math.floor(step/8)%bass.length];
    const idx=step%8, shift=[0,0,-2,0][Math.floor(step/8)%4];
    if(idx%2===0||idx===7)note(lead[idx]+shift,wave,next,beat*.91,.09);
    if(idx===0||idx===4){note(root,'sine',next,beat*1.5,.13);note(root+12,'triangle',next,beat*.9,.055)}
    if((idx===2||idx===6)&&bpm>100)note(42,'sine',next,beat*.26,.07);
    next+=beat;step=(step+1)%32;
   }
  };
  pump();timer=setInterval(pump,85);
 }
 return {
  async enable(id){
   track=id;allowed=true;
   try{
    ctx??=new (window.AudioContext||window.webkitAudioContext)();
    await ctx.resume();
    if(allowed)start();
    return allowed&&(ctx.state==='running');
   }catch{allowed=false;stop();return false}
  },
  select(id){if(track===id)return;stop();track=id;start()},
  mute(){allowed=false;stop()},
  visible(show){if(!show)stop();else if(allowed&&ctx){const tag=generation;ctx.resume().then(()=>{if(tag===generation)start()}).catch(()=>{})}},
  effect(win){if(!allowed||!group||ctx.state!=='running')return;note(win?87:53,'sine',ctx.currentTime+.005,.12,.12)}
 };
}
