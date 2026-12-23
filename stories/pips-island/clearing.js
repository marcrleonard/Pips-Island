// Day 6: the friends clear the rockfall in the western pass together.
// Tap a friend, then tap a rock whose word matches their job. Every pile needs a few jobs, one after another.
// No timer, no losing: a wrong pick gets a kind line from the friend. Progress is saved in S.home.clearing.
const CLEAR_FRIENDS=[
  {id:'mole',name:'Digby',verb:'Dig',pose:'digby-tunnel'},
  {id:'hog',name:'Hazel',verb:'Roll',pose:'hazel-roll'},
  {id:'crab',name:'Grandpa',verb:'Chip',pose:'grandpa-chip'},
  {id:'duck',name:'Ducklings',verb:'Carry',pose:'ducklings-carry'},
  {id:'seal',name:'Pearl',verb:'Nudge',pose:'pearl-nudge'},
  {id:'puffin',name:'Captain',verb:'Spot',pose:'captain-scout'},
];
// The jobs each pile needs, in order.
const CLEAR_PILES=[['mole','hog'],['crab','duck'],['puffin','seal'],['mole','crab','duck'],['puffin','hog','duck'],['crab','hog','seal']];
const CLEAR_SPOTS=[[130,108],[360,108],[590,108],[130,252],[360,252],[590,252]];
const CLEAR_ROCKS=['pass-boulder','pass-slab','pass-moss'];
const CLEAR_ATLASES=['pass-rocks','pass-helpers','pass-effects'];
let clearingOpen=false, clearSel=null, clearBusy=false, clearAnim=null;
const clearHeard=new Set();
const clearFriend=id=>CLEAR_FRIENDS.find(f=>f.id===id);

function passOpen(){ return S.day>=6 && !!S.home?.pathClear; }
function clearingLeft(){
  const c=S.home.clearing??={left:CLEAR_PILES.map(p=>p.length)};
  return c.left;
}
function clearingDone(){ return clearingLeft().filter(n=>n===0).length; }
function clearingNeed(i){ const left=clearingLeft()[i]; return left?CLEAR_PILES[i][CLEAR_PILES[i].length-left]:null; }

async function openClearing(){
  clearGoal(); dragging=false;
  for (const k in keys) keys[k]=false;
  try { await Promise.all(CLEAR_ATLASES.map(g=>loadStoryAtlas(g).ready)); }
  catch (error) { console.warn('Could not load the clearing art',error); return; }
  if (S.dialog || recipe.open || S.trans) return;
  clearingLeft();
  clearSel=null; clearBusy=false; clearAnim=null; clearingOpen=true;
  paintClearing();
  recipe.showModal();
  playConversationVoice('pip.clear.how');
}
function clearHint(){ playConversationVoice('pip.clear.how'); }

function clearSprite(name,x,y,k,flip=1,alpha=1){
  const s=STORY_ART.sprites[name], img=storyAtlases[s.atlas]?.bmp;
  if (!img) return;
  const [dx,dy,w,h]=s.draw;
  bench.save(); bench.globalAlpha=alpha; bench.translate(x,y); bench.scale(flip*k,k);
  bench.drawImage(img,...s.rect,dx,dy,w,h);
  bench.restore();
}
function clearPileRocks(i,left,wobble){
  const [x,y]=CLEAR_SPOTS[i];
  const offsets=[[-44,8],[44,12],[0,-20]];
  for (let n=0;n<left;n++){
    const [ox,oy]=offsets[n];
    const top=n===left-1;
    const art=wobble&&top?'rock-wobble-'+(1+Math.floor(wobble*9)%3):CLEAR_ROCKS[(i+n)%3];
    bench.fillStyle='rgba(40,60,30,.28)';
    bench.beginPath(); bench.ellipse(x+ox,y+oy+4,42,10,0,0,7); bench.fill();
    clearSprite(art,x+ox,y+oy,wobble&&top?2.5:1.8,n%2?-1:1);
  }
}
function clearWord(text,x,y,size,color='#fff8e4'){
  bench.font='800 '+size+'px Grandstander, system-ui, sans-serif';
  bench.textAlign='center'; bench.textBaseline='middle';
  bench.lineWidth=size/4; bench.lineJoin='round';
  bench.strokeStyle='#3d4a2a'; bench.strokeText(text,x,y);
  bench.fillStyle=color; bench.fillText(text,x,y);
}
// anim: {pile, friend, t} while a friend is working (t in seconds)
function drawClearing(anim){
  bench.setTransform(1.5,0,0,1.5,0,0); bench.imageSmoothingQuality='high';
  const sky=bench.createLinearGradient(0,0,0,480);
  sky.addColorStop(0,'#d3e6a6'); sky.addColorStop(.7,'#93b968'); sky.addColorStop(1,'#78a057');
  bench.fillStyle=sky; bench.fillRect(0,0,720,480);
  bench.fillStyle='rgba(235,208,150,.55)';
  bench.beginPath(); bench.ellipse(360,205,350,36,0,0,7); bench.fill();
  const left=clearingLeft();
  CLEAR_SPOTS.forEach(([x,y],i)=>{
    const need=clearingNeed(i), working=anim&&anim.pile===i;
    if (need && !working && clearSel===need){
      bench.fillStyle='rgba(255,226,120,.55)';
      bench.beginPath(); bench.ellipse(x,y+4,108,46,0,0,7); bench.fill();
    }
    if (left[i]) clearPileRocks(i,left[i],working?anim.t:0);
    if (anim && anim.dust && anim.pile===i){
      const a=Math.max(0,1-anim.dust/.7);
      [['dust-1',-50,-6],['dust-2',10,-18],['dust-3',60,-4]].forEach(([n,ox,oy],j)=>clearSprite(n,x+ox,y+oy-anim.dust*30,2.4,j%2?-1:1,a));
    }
    if (left[i]){
      clearWord(CLEAR_FRIENDS.find(f=>f.id===need).verb,x,y+40,28);
      const total=CLEAR_PILES[i].length;
      bench.fillStyle='#fff8e4';
      for (let n=0;n<total;n++){
        bench.globalAlpha=n<total-left[i]?1:.45;
        bench.beginPath(); bench.arc(x+(n-(total-1)/2)*18,y+64,5.5,0,7); bench.fill();
      }
      bench.globalAlpha=1;
    }
  });
  bench.fillStyle='rgba(255,246,218,.9)';
  bench.beginPath(); bench.roundRect(8,352,704,122,22); bench.fill();
  CLEAR_FRIENDS.forEach((f,i)=>{
    const x=64+i*118.4, y=412, picked=clearSel===f.id, working=anim&&anim.friend===f.id;
    if (picked){
      bench.fillStyle='#ffd45f'; bench.beginPath(); bench.roundRect(x-54,358,108,110,18); bench.fill();
    }
    clearSprite(f.pose,x,y-2+(working?Math.sin(anim.t*40)*2:0),.82+(picked?.06:0));
    clearWord(f.name,x,446,15,'#fff8e4');
    clearWord(f.verb,x,466,17,'#ffe58a');
  });
  if (anim && anim.friend && !anim.dust){
    const [x,y]=CLEAR_SPOTS[anim.pile], f=clearFriend(anim.friend);
    clearSprite(f.pose,x+(anim.friend==='mole'?0:62),y-6+Math.sin(anim.t*30)*2,1.7,1);
  }
}
function paintClearing(anim=null){
  drawClearing(anim);
  const done=clearingDone();
  recipeLabel(done===CLEAR_PILES.length?'The path is clear!':clearSel?'Now tap a rock with that word':'Tap a friend to help',done+'/'+CLEAR_PILES.length);
  station.querySelectorAll('button').forEach(el=>el.remove());
  if (clearBusy || done===CLEAR_PILES.length) return;
  CLEAR_FRIENDS.forEach((f,i)=>recipeButton(64+i*118.4,412,108,112,f.name+', '+f.verb,()=>{
    clearSel=clearSel===f.id?null:f.id; chime([523+i*40],.06); paintClearing();
  }));
  CLEAR_SPOTS.forEach(([x,y],i)=>{
    if (!clearingLeft()[i]) return;
    recipeButton(x,y+10,200,128,'Rocks that need '+clearFriend(clearingNeed(i)).verb,()=>tapClearPile(i));
  });
}
function tapClearPile(i){
  if (clearBusy) return;
  if (!clearSel){ chime([392],.08); return; }
  const need=clearingNeed(i);
  if (clearSel!==need){
    chime([330,294],.1);
    playConversationVoice('pip.clear.no.'+clearSel);
    return;
  }
  const friend=clearSel;
  clearBusy=true; clearSel=null;
  if (!clearHeard.has(friend)){ clearHeard.add(friend); playConversationVoice('pip.clear.ok.'+friend); }
  else chime([523,659],.07);
  const start=performance.now();
  const step=now=>{
    if (!clearingOpen) return;
    const t=(now-start)/1000;
    if (t<1.4){ paintClearing({pile:i,friend,t}); station.querySelectorAll('button').forEach(el=>el.remove()); requestAnimationFrame(step); }
    else finishClearStep(i);
  };
  requestAnimationFrame(step);
}
function finishClearStep(i){
  const left=clearingLeft();
  left[i]--;
  const cleared=left[i]===0;
  chime(cleared?[659,784,988]:[523,659],.1);
  saveNow();
  if (!cleared){ clearBusy=false; paintClearing(); return; }
  const start=performance.now();
  const dust=now=>{
    if (!clearingOpen) return;
    const t=(now-start)/1000;
    if (t<.7){ drawClearing({pile:i,dust:t}); requestAnimationFrame(dust); return; }
    clearBusy=false;
    if (clearingDone()===CLEAR_PILES.length) finishClearing(); else paintClearing();
  };
  requestAnimationFrame(dust);
}
function finishClearing(){
  S.home.pathClear=true;
  clearingOpen=false;
  recipe.close(); stopVoice(); dragging=false;
  for (const k in grids) delete grids[k];
  chime([523,659,784,1047],.14);
  saveNow(); renderQuests();
  speak('pip.clear.done');
}
// Walking up to the rocks on Day 6 starts the mission.
function clearingInvite(){
  const first=!S.home.clearing?.seen;
  S.home.clearing??={left:CLEAR_PILES.map(p=>p.length)};
  S.home.clearing.seen=true;
  offer(first?'pip.clear.intro':'pip.clear.again','Clear the path',openClearing);
}
