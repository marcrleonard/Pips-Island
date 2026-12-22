// Bath time is an optional visit, independent of the eels quest. Use the
// same painted activity panel as Hazel. S.home survives the next morning.
const puffNames=['Puddle','Skipper','Poppy','Moss'];
const puffToys=['toy-duck','toy-boat','toy-octopus','toy-turtle'];
const toyNames=['duck','boat','octopus','turtle'];
const shelfSpots=[[277,118],[404,118],[150,241],[294,241],[400,241],[207,375]];
const soapSpots=[[185,229],[536,224],[361,270],[290,64],[465,78]];
const shellTones=[523,659,784], shellColors=['#71c6bf','#ffd36e','#f59a98'];
const lullabies=[[0,1],[1,2,0],[0,2,1,0],[0,1,2,1,0]];
const puffSong=lullabies[3].map(n=>shellTones[n]);
const sleepCount=()=>S.home.pufflings?.filter(p=>p?.stage==='asleep').length || 0;
let puffIndex, tuneTimer, litShell=-1, puffGuide=false;
function inviteBath(first=[],next){
  S.home.bathInvite=true;
  offer([...first,'nana.bath.offer'],'Bath time',()=>{
    S.home.bathReady=true;
    speak('nana.bath.plan',next);
  });
}
function startNearbyBath(){
  if (S.quests.eels.state!=='done') return false;
  const i=nests.findIndex(([x,y])=>d2(x,y,S.player.x,S.player.y)<46);
  if (i<0) return false;
  S.bathTarget=-1;
  if (!['hunt','tub','nest','tucked','bath-items'].every(k=>storyAtlases['puff-'+k]?.bmp)) return false;
  clearGoal(); dragging=false;
  for (const k in keys) keys[k]=false;
  if (!S.home.bathReady && !S.home.pufflings?.some(Boolean)){
    inviteBath([],startNearbyBath);
    return true;
  }
  puffIndex=i;
  const flock=S.home.pufflings??=[];
  if (!flock[i] || (flock[i].stage==='hunt' && flock[i].level<sleepCount())){
    const level=sleepCount();
    const toys=shuffled([0,1,2,3].filter(id=>id!==i)).slice(0,level+1);
    const slots=shuffled([0,1,2,3,4,5]).slice(0,toys.length+1);
    flock[i]={stage:'hunt',level,places:[i,...toys].map((id,j)=>[id,slots[j]]),spots:[],note:0};
  }
  puffGuide=false;
  paintPuff();
  recipe.showModal();
  narratePuff();
  return true;
}
function currentPuff(){ return S.home.pufflings[puffIndex]; }
function narratePuff(){
  const {stage}=currentPuff();
  playConversationVoice('nana.bath.'+(stage==='hunt'?toyNames[puffIndex]:stage));
  if (stage==='song') playPuffTune();
}
function puffHint(){
  puffGuide=true; stopPuffTune(); paintPuff();
  if (currentPuff().stage==='song') playConversationVoice('nana.bath.help');
  else narratePuff();
}
function puffStage(stage){
  const p=currentPuff();
  p.stage=stage; p.spots=[]; puffGuide=false;
  if (stage==='asleep'){
    chime([784,659,523],.24);renderQuests();
  }
  paintPuff();narratePuff();
}
function puffRing(x,y,r){
  bench.strokeStyle='#fff8b1';bench.lineWidth=6;
  bench.beginPath();bench.arc(x,y,r,0,Math.PI*2);bench.stroke();
}
function puffText(text,x,y,size){
  bench.fillStyle='#51351f';bench.font='bold '+size+'px system-ui';
  bench.textAlign='center';bench.textBaseline='middle';bench.fillText(text,x,y);
}
function paintPuff(){
  const p=currentPuff(), stage=p.stage;
  if (stage==='hunt') paintToyShelf(p);
  else if (['soap','rinse','dry'].includes(stage)) paintBath(p);
  else paintNest(p);
  saveNow();
}
function paintToyShelf(p){
  stationBackground('puff-hunt');
  recipeLabel('Find the '+toyNames[puffIndex],puffNames[puffIndex]);
  // A little picture at the bottom is the clue, even with narration off.
  disc(360,438,44,'#835534');disc(360,438,40,'#fff2c9');
  food(puffToys[puffIndex],360,438,78);
  for (const [id,j] of p.places){
    const [x,y]=shelfSpots[j];
    food(puffToys[id],x,y,102);
    if (puffGuide && id===puffIndex) puffRing(x,y,51);
    recipeButton(x,y,110,110,toyNames[id],()=>{
      if (id!==puffIndex) return puffHint();
      chime([523,784],.12); puffStage('soap');
    });
  }
}
function paintBath(p){
  const {stage,spots,level}=p, count=2+level;
  stationBackground('puff-tub');
  food(puffToys[puffIndex],144,306,94);
  const tool={soap:'soap',rinse:'jug',dry:'towel'}[stage];
  recipeLabel({soap:'Wash the stars',rinse:'Rinse the bubbles',dry:'Tap the towel'}[stage],
    stage==='dry'?puffNames[puffIndex]:spots.length+'/'+count);
  disc(630,396,70,'#713f24');disc(630,396,65,'#fff3d5');
  food('puff-'+tool,630,396,126);
  if (stage==='dry'){
    puffRing(630,396,64);
    recipeButton(630,396,150,150,'Dry with the towel',()=>puffStage('song'));
    return;
  }
  soapSpots.slice(0,count).forEach(([x,y],i)=>{
    const done=spots.includes(i);
    if (stage==='soap' && !done){
      disc(x,y,29,'#674018cb');puffText('★',x,y,39);
      bench.fillStyle='#ffe480';bench.fillText('★',x,y-2);
    } else if (stage==='soap' || !done) food('puff-foam',x,y,137);
    if (done) return;
    if (puffGuide && i===soapSpots.findIndex((_,j)=>!spots.includes(j))) puffRing(x,y,46);
    recipeButton(x,y,118,113,(stage==='soap'?'Wash ':'Rinse ')+(i+1),()=>washSpot(i));
  });
}
function washSpot(i){
  const p=currentPuff();
  if (p.spots.includes(i)) return;
  p.spots.push(i);
  chime([440+80*p.spots.length,700+80*p.spots.length],.05);
  if (p.spots.length===2+p.level) puffStage(p.stage==='soap'?'rinse':'dry');
  else paintPuff();
}
// Capture on the stable panel. Repainting replaces individual buttons.
// A new stroke starts the rinse, so a child can admire the foam first.
station.addEventListener('pointerdown',e=>{
  if (S.scene!=='nursery' || !e.isPrimary) return;
  const p=currentPuff(), stage=p.stage;
  if (stage!=='soap' && stage!=='rinse') return;
  station.setPointerCapture(e.pointerId);
  const r=station.getBoundingClientRect();
  function sweep(event){
    if (event.pointerId!==e.pointerId || stage!==p.stage) return;
    const x=(event.clientX-r.left)*720/r.width, y=(event.clientY-r.top)*480/r.height;
    const i=soapSpots.findIndex(([cx,cy])=>d2(cx,cy,x,y)<63);
    if (i>=0 && i<p.level+2) washSpot(i);
  }
  station.addEventListener('pointermove',sweep);
  station.addEventListener('lostpointercapture',()=>station.removeEventListener('pointermove',sweep),{once:true});
  sweep(e);
});
// Only the demonstration has a tempo. The child's notes can be as far
// apart as they like. Replaying or missing a note keeps every correct one.
function stopPuffTune(){
  clearTimeout(tuneTimer);litShell=-1;
}
function playPuffTune(){
  stopPuffTune();
  const p=currentPuff(), notes=lullabies[p.level];
  let j=0;
  function play(){
    if (!recipe.open || S.scene!=='nursery' || p.stage!=='song') return;
    litShell=notes[j++]??-1;
    // Preserve the buttons under a finger while the demonstration plays.
    paintNest(p,true);
    if (litShell!==-1){
      chime([shellTones[litShell]],.24);
      tuneTimer=setTimeout(play,740);
    }
  }
  tuneTimer=setTimeout(play,400);
}
function singNote(i){
  stopPuffTune();
  const p=currentPuff(), notes=lullabies[p.level];
  if (notes[p.note]!==i) return puffHint();
  chime([shellTones[i]],.23);
  p.note++;
  if (p.note===notes.length) return puffStage('tuck');
  paintPuff();
}
function paintNest(p,preview=false){
  const {stage,level,note}=p, name=puffNames[puffIndex];
  if (preview) bench.drawImage(storyAtlases['puff-nest'].bmp,0,0,720,480);
  else stationBackground(stage==='asleep'?'puff-tucked':'puff-nest');
  food(puffToys[puffIndex],533,282,112);
  if (stage==='asleep'){
    recipeLabel('Goodnight, '+name,sleepCount()+'/4');
    disc(647,410,48,'#c3da89');puffText('✓',647,409,50);
    recipeButton(647,410,125,121,'Back to Nana',()=>{
      leaveRecipe();
      if (sleepCount()===4 && !S.home.lullaby){
        S.home.lullaby=true;saveNow();speak('nana.bath.goodnight');
      }
    });
    return;
  }
  if (stage==='tuck'){
    recipeLabel('Pull up the quilt',name);
    disc(360,418,42,'#ffde83');puffText('↑',360,412,52);
    const quilt=recipeButton(360,410,558,140,'Tuck in '+name,()=>puffStage('asleep'));
    quilt.onpointerdown=e=>{
      quilt.setPointerCapture(e.pointerId);
      const start=e.clientY;
      quilt.onpointermove=move=>{
        if (move.buttons && start-move.clientY>30) puffStage('asleep');
      };
    };
    return;
  }
  const notes=lullabies[level];
  recipeLabel(litShell>=0?'Listen…':'Play the lullaby',note+'/'+notes.length);
  const guide=puffGuide || level===0;
  notes.forEach((n,i)=>{
    const x=360+(i-(notes.length-1)/2)*50;
    disc(x,45,23,'#573222');
    disc(x,45,18,i<note || guide || litShell>=0?shellColors[n]:'#ffeac8');
    puffText(i<note?'✓':guide || litShell>=0?n+1:'·',x,45,22);
  });
  disc(85,391,50,'#ffe6a9');puffText('↻',85,388,54);
  if (!preview) recipeButton(85,391,115,120,'Replay lullaby',playPuffTune);
  shellColors.forEach((color,i)=>{
    const x=240+162*i, glow=litShell===i || (litShell<0 && guide && notes[note]===i);
    disc(x,391,62,'#5f3b26');disc(x,389,57,color);
    if (glow) puffRing(x,389,64);
    food('puff-shell',x,375,86);
    puffText(i+1,x,422,25);
    if (!preview) recipeButton(x,391,141,140,'Shell '+(i+1),()=>singNote(i));
  });
}
