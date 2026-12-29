// The first supper takes place on the actual grass below Bramble's oak.
// Friends sit within reach even on a portrait screen. Save the shared slices,
// not the animation clock or the guests' temporary positions.
const supperGuests={
  duck:[1072,995], hog:[1155,951], owl:[1243,965],
  mole:[1304,1035], mouse:[1240,1110], crab:[1069,1103]
};
const supperX=1179,supperY=1033;
function beginSupper(served=[],night){
  clearGoal();dragging=false;
  S.ending=1;
  S.picnic={served:served.slice(),last:null,playing:false};
  Object.assign(S.player,{x:1149,y:1134,moving:false,face:1});
  for(const n of S.npcs){
    const [x,y]=supperGuests[n.id];
    Object.assign(n,{scene:'island',x,y,moving:false,route:null,walk:null,digging:false,face:x<supperX?1:-1});
  }
  S.ducklings.forEach((d,i)=>{
    const x=1009+i*23,y=1007+i*6;
    Object.assign(d,{x,y,state:'picnic',goal:[x,y]});
  });
  renderQuests();
  if(night) return headHome(night);
  if(!served.length)speak('pip.picnic.share');
  else if(served.length===Object.keys(supperGuests).length)finishSupper();
}
function supperTap(pos){
  const p=S.picnic;
  if(!p || p.playing || S.dialog || pendingDialogue===S)return;
  const guests=Object.keys(supperGuests);
  const distance=id=>{const [x,y]=supperGuests[id];return d2(x,y-20,pos.x,pos.y);};
  const next=guests.filter(k=>!p.served.includes(k));
  if(!next.length)return finishSupper();
  const nearest=next.sort((a,b)=>distance(a)-distance(b))[0];
  const id=d2(pos.x,pos.y,supperX,supperY)<49?next[0]:nearest;
  if(distance(id)>51 && d2(pos.x,pos.y,supperX,supperY)>=49)return;
  p.last=id;p.at=S.t;p.playing=true;
  chime([523,659],.085);
  gameDelay(()=>speak('pip.picnic.'+(id==='mouse'?'tune':id),()=>{
    p.served.push(id);
    saveNow();
    const ready=()=>{p.playing=false;if(p.served.length===guests.length)finishSupper();};
    if(id==='mouse'){
      p.song=S.t;
      chime(SONG_ROUNDS[0].map(i=>NOTES[i]),.39);
      gameDelay(()=>chime(SONG_ROUNDS[1].map(i=>NOTES[i]),.39),1480);
      gameDelay(ready,3300);
    }else ready();
  }),420);
}
// The first hint of the whale. Fern plays once more, the island goes quiet, and the sea answers.
// Everyone jumps and talks it over, then looks out at the water together to hear it again.
const seaView=[2195,1040], seaSinger=[2288,1030];
function finishSupper(){
  const p=S.picnic;
  p.playing=true;
  const later=(run,ms)=>gameDelay(()=>{if(S.picnic===p)run();},ms);
  later(()=>speak('pip.picnic.encore',()=>{
    later(()=>{p.song=S.t;p.encore=true;chime(SONG_ROUNDS[0].map(i=>NOTES[i]),.39);},350);
    later(()=>seaSong(.7),3300);
    later(()=>{p.gasp=S.t;lookToSea();},4500);
    later(()=>speak('pip.picnic.whoa',()=>{
      p.look=p.drift=true;
      later(()=>{p.echo=S.t;seaSong(1);},2300);
      later(()=>{p.look=false;},6900);
      later(()=>speak('pip.picnic.reply',headHome),8500);
    }),7100);
  }),500);
}
// Stay in the evening until the player chooses sleep. The Home button can
// restart the walk after a detour, and a saved evening skips the encore.
function headHome(night){
  S.picnic.bedtime=true;
  S.picnic.drift=false;
  S.picnic.playing=true;
  if(night){
    S.scene=night.scene;
    Object.assign(S.player,{x:night.x,y:night.y});
    cam.snap=true;
  }
  renderQuests();
  // The player walks Pip home: the door sparkles, nothing moves him.
  saveNow();
}
// Days 2 and up end the same way: Pip says everyone is helped, the player walks him home
// through the evening glow and chooses sleep himself.
// The end-of-day gathering is scripted, but the walk home afterwards is free: every way between places stays open.
function eveningLocked(){ return !!S.ending && !S.picnic?.bedtime; }
function beginBedtime(){
  if(S.picnic)return;
  speak('pip.bed.d'+S.day,()=>{
    S.picnic={served:[],last:null,playing:true,bedtime:true,later:true};
    S.ending=Math.max(S.ending,.5);
    // Every day: Pip stays where he is and the player walks him home (from the deep, up through the cove).
    headHome();
  });
}
function sleepAfterSupper(){
  if(!S.picnic?.bedtime || S.scene!=='home' || S.climbing!=null)return;
  library.close();
  clearGoal();
  dragging=false;
  S.sleeping=S.climbing=S.t;
  chime([659,523,392],.25);
  gameDelay(()=>{
    S.climbing=null;
    S.picnic=null;
    S.finished=true;
    saveNow();
    showEndCard();
  },2150);
}
function lookToSea(){
  for(const f of [...S.npcs,...S.ducklings,S.player])f.face=1;
}
// Everyone hops in surprise, one after another.
function updateSupper(){
  const age=S.t-S.picnic.gasp;
  if(!(age<2))return;
  S.npcs.forEach((n,i)=>{
    const u=(age-i*.07)/.42;
    n.y=supperGuests[n.id][1]-(u>0&&u<1?15*Math.sin(u*Math.PI):0);
  });
}
const seaBeat=.78;
// Fern's three notes, low and slow, each sliding up into place and echoing over the water.
function seaSong(volume){
  if(!actx)return;
  const t=actx.currentTime+.03;
  SONG_ROUNDS[0].forEach((n,i)=>{
    const f=NOTES[n]/2,at=t+i*seaBeat,long=i===2?2.1:1.25;
    [[0,1],[.43,.36],[.86,.15]].forEach(([wait,fade])=>{
      softNote(actx.destination,at+wait,f*.84,f,long,.17*fade*volume);
      softNote(actx.destination,at+wait+.05,f/2*.84,f/2,long,.12*fade*volume);
      softNote(actx.destination,at+wait+.1,f*2,f*2,long*.7,.02*fade*volume);
    });
  });
}
function distantSong(){
  if(!actx)return;
  const t=actx.currentTime;
  SONG_ROUNDS[0].forEach((n,i)=>{
    const f=NOTES[n]/3;
    softNote(actx.destination,t+i*.56,f*.89,f,.95,.082);
    softNote(actx.destination,t+i*.56+.18,f*2,f*2,.8,.016);
  });
}
// Each answering note lights the water, in the colour of the crystal it copies.
const seaColors=['255,176,208','190,244,214','206,184,255'];
function seaLights(age){
  const [x0,y0]=seaSinger;
  SONG_ROUNDS[0].forEach((n,i)=>{
    const u=(age-i*seaBeat)/3;
    if(u<0||u>1)return;
    const x=x0+(i-1)*52,y=y0+[14,-20,8][i],fade=Math.min(1,u*9)*(1-u);
    ctx.save();ctx.translate(x,y);ctx.scale(1,.42);
    const glow=ctx.createRadialGradient(0,0,2,0,0,58);
    glow.addColorStop(0,`rgba(${seaColors[i]},${.85*fade})`);glow.addColorStop(1,`rgba(${seaColors[i]},0)`);
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,58,0,Math.PI*2);ctx.fill();
    for(let k=0;k<3;k++){
      const r=(u-k*.13)*105;
      if(r<=0)continue;
      ctx.strokeStyle=`rgba(${seaColors[i]},${.9*fade})`;ctx.lineWidth=3-k*.7;
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  });
}
function supperGround(){
  groundContact(supperX,supperY,69,39,.32);
  paintStorySprite('picnic',supperX,supperY,1,1.04);
}
function supperDetails(t){
  const p=S.picnic;
  for(const [id,[x,y]] of Object.entries(supperGuests)){
    const served=p.served.includes(id);
    if(!served && !p.playing && !S.dialog)sparkle(x,y-(id==='crab'?38:56),t+x);
    if(!served && p.last!==id)continue;
    const u=p.last===id?Math.min(1,(t-p.at)/.4):1;
    const px=supperX+u*(x+(x<supperX?23:-23)-supperX),py=supperY+u*(y+10-supperY);
    groundContact(px,py,11,3,.45);
    paintStorySprite('kitchen-pie',px,py-Math.sin(u*Math.PI)*27,1,.44);
  }
  if(p.song!=null && t-p.song<3.3){
    const beat=Math.floor((t-p.song)/.39);
    const note=beat<3?SONG_ROUNDS[0][beat]:p.encore?null:SONG_ROUNDS[1][beat-4];
    if(note!=null)paintStorySprite('song-crystal-'+note,1240,1063,1,.65);
  }
  if(t-p.gasp<2){
    for(const n of S.npcs)marker(n.x,n.y-MARK_Y[n.id],t,'new');
  }
  if(t-p.echo<6)seaLights(t-p.echo);
}
