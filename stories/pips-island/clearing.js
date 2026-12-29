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
// The same six clusters are drawn in island space before, during and after a job.
const CLEAR_SPOTS=[[16,616],[114,565],[198,644],[43,726],[133,685],[183,800]];
const CLEAR_ATLASES=['pass-rocks','pass-helpers','pass-effects','pass-motion','pass-cleared'];
let clearingOpen=false, clearSel=null, clearAnim=null, clearView=null;
const clearHeard=new Set();
const clearFriend=id=>CLEAR_FRIENDS.find(f=>f.id===id);
function passOpen(){ return S.day>=6 && !!S.home?.pathClear; }
function clearingLeft(){
  const c=S.home.clearing??={left:CLEAR_PILES.map(p=>p.length)};
  return c.left;
}
function clearingDone(){ return clearingLeft().filter(n=>n===0).length; }
function clearingNeed(i){ const left=clearingLeft()[i]; return left?CLEAR_PILES[i][CLEAR_PILES[i].length-left]:null; }

// The same big heap as Days 1-5 stays in place. Each rock belongs to its nearest work pile and goes when
// that pile is cleared; rocks right around a pile still being worked are left out so it stays easy to tap.
const pileOf=new Map();
function rockPile(r){
  if (!pileOf.has(r)) pileOf.set(r,CLEAR_SPOTS.reduce((best,[x,y],i)=>
    (r[0]-x)**2+(r[1]-y)**2 < (r[0]-CLEAR_SPOTS[best][0])**2+(r[1]-CLEAR_SPOTS[best][1])**2 ? i : best,0));
  return pileOf.get(r);
}
function addClearingRocks(ents){
  const left=clearingLeft();
  // drawn behind the work piles so the friends' jobs always show on top
  addRockfall(ents,r=>left[rockPile(r)]>0 && !CLEAR_SPOTS.some(([x,y],i)=>left[i] && Math.abs(r[0]-x)<56 && Math.abs(r[1]-y)<46),
    ':'+left.map(n=>n?1:0).join(''),true);
  CLEAR_SPOTS.forEach(([x,y],i)=>{
    if (!left[i]) return;
    ents.push({y,f:()=>drawPassPile(i,x,y,left[i])});
  });
}
function drawPassPile(i,x,y,left){
  const job=clearingNeed(i), a=clearAnim?.pile===i?clearAnim:null;
  const t=a?.t||0, push=job==='hog'||job==='seal';
  const move=clearEase((t-.78)/.85), hit=clearEase((t-1.05)/.45);
  const fade=1-clearEase((t-1.52)/.45);
  const stone=(name,dx,dy,k,angle=0)=>{
    const [,oy,w,h]=STORY_ART.sprites[name].draw;
    groundContact(x+dx,y+dy+(oy+h-2)*k,k*w*.48,k*5,.65);
    paintStorySprite(name,x+dx,y+dy,1,k,angle);
  };
  // Scatter loose stones around the base. As the last job finishes they go too.
  ctx.save();
  if(left===1) ctx.globalAlpha*=fade;
  stone('pass-pebbles',i%2?28:-32,7,.78,.17);
  if(left>1){
    stone(i%2?'mossy-rock':'pass-moss',i%2?24:-23,-24,1.18,-.15);
    stone('pass-boulder',i%2?-26:26,-16,.83,.24);
  }
  ctx.restore();
  // Smaller stones below the working face show how much is left.
  for(let n=1;n<left;n++) stone(n===1?'pass-slab':'pass-moss',n===1?-23:23,-n*8,1.12,n===1?-.12:.08);
  const face={mole:'pass-boulder',hog:'pass-moss',crab:'pass-slab',duck:'pass-pebbles',seal:'mossy-rock',puffin:'pass-boulder'}[job];
  ctx.save();
  ctx.globalAlpha*=fade;
  if(job==='crab' && t>1.08){
    for(const side of [-1,1]) stone('pass-pebbles',side*hit*25,5-14*Math.sin(Math.PI*hit),.9);
  } else {
    const rolling=push?move*57:0;
    const lift=job==='mole'?hit*13:0;
    const shake=job==='crab' || job==='mole'?Math.sin(t*32)*.085:0;
    if(job!=='duck' || t<.84)stone(face,-rolling,-lift,1.38,shake-rolling/32);
  }
  ctx.restore();
  if(a){
    const phase=Math.floor(t*8), u=clearEase(t/.42);
    const stroll=job==='duck' && t>.84;
    let dx=54+(1-u)*52, dy=6, frame=0;
    if(job==='puffin'){
      dx=86-160*t/2;dy=-33-33*Math.sin(t*Math.PI/2);
      frame=phase%4;
    }else if(job==='duck'){
      frame=stroll?2+phase%2:t>.45?1:0;
      dx=63*(1-u)+12+move*65;dy+=stroll?Math.sin(t*18)*2:0;
    }else if(push){
      dx-=move*57;
      frame=t<.44?0:t<.82?1:t<1.59?2:3;
    }else{
      frame=t<.32?0:t>1.18?3:[0,1,2][phase%3];
      if(job==='mole')dx-=u*24;
    }
    ctx.save();ctx.globalAlpha*=u*fade;
    groundContact(x+dx,y+6,24,6,job==='puffin'?.22:.52);
    paintStorySprite(job+'-frame'+frame,x+dx,y+dy,stroll?1:-1,1.1);
    ctx.restore();
    const dust=(t-1.06)/.86;
    if (dust>0 && dust<1 && job!=='puffin'){
      ctx.save();ctx.globalAlpha*=Math.sin(Math.PI*dust)*.84;
      for (const side of [-1,1])paintStorySprite('dust-'+(1+Math.floor(dust*3)),x+side*30*dust,y-12*dust,side,1.25);
      ctx.restore();
    }
  }
}
const clearEase=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
async function openClearing(){
  clearGoal(); dragging=false;
  const state=S;
  for (const k in keys) keys[k]=false;
  try { await Promise.all(CLEAR_ATLASES.map(g=>loadStoryAtlas(g).ready)); }
  catch (error) { console.warn('Could not load the clearing art',error); return; }
  if (state!==S || S.scene!=='island' || S.dialog || recipe.open || S.trans) return;
  if (clearingDone()===CLEAR_PILES.length) return finishClearing();
  clearSel=null; clearAnim=null; clearingOpen=true;
  clearView={x:cam.x+cam.vw/2,y:cam.y+cam.vh/2,z:cam.z,t:0};
  S.player.moving=false; S.player.face=-1;
  recipe.classList.add('clearing');
  recipe.showModal();
  buildClearingControls();
  playConversationVoice('pip.clear.how');
}
function clearHint(){ playConversationVoice('pip.clear.how'); }
function closeClearing(){
  clearingOpen=false; clearAnim=null; clearSel=null; station.classList.remove('working');
  recipe.classList.remove('clearing');
  station.querySelectorAll('button').forEach(b=>b.remove());
}
function stepClearing(dt){
  // Let the normal camera ease back to Pip when the work is done.
  S.t+=dt;
  const v=clearView;
  v.t+=dt;
  const u=clearEase(v.t/.7);
  const top=recipe.querySelector('header').offsetHeight+12;
  const bottom=station.querySelector('.helper')?.offsetHeight||80;
  const h=Math.max(140,innerHeight-top-bottom-20);
  const focus=clearAnim ? Math.sin(Math.PI*clearAnim.t/2)**2 : 0;
  const [fx,fy]=clearAnim ? CLEAR_SPOTS[clearAnim.pile] : [0,0];
  const zoom=Math.min(innerWidth/450,h/373,2.5)*(1+.34*focus);
  cam.z=v.z+(zoom-v.z)*u;
  cam.vw=innerWidth/cam.z;cam.vh=innerHeight/cam.z;
  cam.x=v.x+(144-v.x+(fx+23-144)*focus*.63)*u-cam.vw/2;
  cam.y=v.y+(658-v.y+(fy-20-658)*focus*.63)*u-cam.vh/2+(bottom+8-top)*u/(2*cam.z);
  if(clearAnim){
    const a=clearAnim;
    a.t+=dt;
    if(a.t>=2){
      const left=clearingLeft();
      left[a.pile]--;
      clearAnim=null;
      chime(left[a.pile]?[523,659]:[659,784,988],.1);
      if(clearingDone()===CLEAR_PILES.length)return finishClearing();
      saveNow();renderQuests();buildClearingControls();
    }
  }
  for(const button of station.querySelectorAll('.pile')){
    const [x,y]=CLEAR_SPOTS[button.dataset.i];
    button.style.left=(x-cam.x)*cam.z+'px';
    button.style.top=(y-cam.y)*cam.z+'px';
  }
}
function buildClearingControls(){
  station.querySelectorAll('button').forEach(el=>el.remove());
  CLEAR_FRIENDS.forEach((f,i)=>{
    const button=recipeButton(0,0,0,0,f.name+', '+f.verb,()=>{
      if (clearAnim) return;
      clearSel=clearSel===f.id?null:f.id;
      chime([523+i*40],.06);refreshClearing();
    });
    button.className='helper';button.dataset.id=f.id;
    button.style.cssText='--slot:'+(i-2.5);
    const pic=document.createElement('canvas');
    pic.width=180;pic.height=112;
    const s=STORY_ART.sprites[f.pose], scale=Math.min(174/s.rect[2],108/s.rect[3]);
    const w=s.rect[2]*scale,h=s.rect[3]*scale;
    pic.getContext('2d').drawImage(storyAtlases[s.atlas].bmp,...s.rect,90-w/2,109-h,w,h);
    button.append(pic,f.verb);
  });
  CLEAR_SPOTS.forEach((_,i)=>{
    const need=clearingNeed(i);
    if(!need)return;
    const verb=clearFriend(need).verb;
    const button=recipeButton(0,0,0,0,'Rocks that need '+verb,()=>tapClearPile(i));
    button.className='pile';button.dataset.i=i;button.dataset.id=need;
    button.removeAttribute('style');
    const label=document.createElement('span');
    label.textContent=verb;button.append(label);
  });
  refreshClearing();
}
function refreshClearing(){
  recipeLabel(clearAnim?clearFriend(clearAnim.friend).name+'…':clearSel?'Tap a rock to '+clearFriend(clearSel).verb.toLowerCase():'Tap a friend to help',clearingDone()+'/'+CLEAR_PILES.length);
  station.classList.toggle('working',!!clearAnim && clearingOpen);
  for (const b of station.querySelectorAll('button')){
    const match=b.dataset.id===clearSel;
    b.classList.toggle('picked',match);
    if(b.classList.contains('helper'))b.setAttribute('aria-pressed',String(match));
    b.disabled=!!clearAnim;
  }
}
function tapClearPile(i){
  if (clearAnim) return;
  const need=clearingNeed(i);
  if (!need)return;
  if (!clearSel || clearSel!==need){
    if(clearSel)playConversationVoice('pip.clear.no.'+clearSel);
    else clearHint();
    station.querySelector('.helper[data-id="'+need+'"]').animate(
      [{translate:'0 0'},{translate:'0 -10px'},{translate:'0 0'}],{duration:470,iterations:2});
    return;
  }
  const friend=clearSel;
  clearAnim={pile:i,friend,t:0};clearSel=null;refreshClearing();
  if (!clearHeard.has(friend)){ clearHeard.add(friend); playConversationVoice('pip.clear.ok.'+friend); }
  else chime([523,659],.07);
}
function finishClearing(){
  S.home.pathClear=true;
  closeClearing();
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
