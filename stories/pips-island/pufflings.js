// Bath time is an optional visit, independent of the eels quest. Use the
// same painted activity panel as Hazel. S.home survives the next morning.
const puffNames=['Puddle','Skipper','Poppy','Moss'];
const puffToys=['toy-duck','toy-boat','toy-octopus','toy-turtle'];
const toyNames=['duck','boat','octopus','turtle'];
const shelfSpots=[[277,118],[404,118],[150,241],[294,241],[400,241],[207,375]];
const shellTones=[523,659,784], shellColors=['#71c6bf','#ffd36e','#f59a98'];
const lullabies=[[0,1,2],[1,2,0,1],[0,2,1,0,2],[2,0,1,2,1,0]];
const puffSong=[0,1,2,1,0].map(n=>shellTones[n]);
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
  if (!['hunt','tub-room','bather','nest','tucked','bath-items'].every(k=>storyAtlases['puff-'+k]?.bmp)) return false;
  clearGoal(); dragging=false;
  for (const k in keys) keys[k]=false;
  if (!S.home.bathReady && !S.home.pufflings?.some(Boolean)){
    inviteBath([],startNearbyBath);
    return true;
  }
  puffIndex=i;
  startPaddling();
  const flock=S.home.pufflings??=[];
  if (!flock[i] || (flock[i].stage==='hunt' && flock[i].level<sleepCount())){
    const level=sleepCount();
    const toys=shuffled([0,1,2,3].filter(id=>id!==i)).slice(0,level+1);
    const slots=shuffled([0,1,2,3,4,5]).slice(0,toys.length+1);
    flock[i]={stage:'hunt',level,places:[i,...toys].map((id,j)=>[id,slots[j]]),spots:[],note:0};
  }
  puffGuide=false; bathProg={};
  paintPuff();
  recipe.showModal();
  narratePuff();
  return true;
}
function currentPuff(){ return S.home.pufflings[puffIndex]; }
function narratePuff(){
  const {stage}=currentPuff();
  playConversationVoice('nana.bath.'+(stage==='hunt'?toyNames[puffIndex]:stage==='soap'?'scrub':stage==='rinse'?'suds':stage));
  if (stage==='song') playPuffTune();
}
function puffHint(){
  puffGuide=true; stopPuffTune(); paintPuff();
  if (currentPuff().stage==='song') playConversationVoice('nana.bath.help');
  else narratePuff();
}
function puffStage(stage){
  const p=currentPuff();
  if (stage==='soap') startPaddling();
  p.stage=stage; p.spots=[]; puffGuide=false; bathProg={};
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
// Each piece keeps the coordinate system of the original 720 × 480 painting.
// The two wing pivots sit behind the breast, with the neck above them.
const bathParts={
  left:[480,0,312,222,116,184], right:[800,0,270,222,432,172],
  body:[0,370,450,240,214,178], head:[0,0,474,360,202,24],
  lidL:[480,230,150,126,267,107], lidR:[640,230,126,120,401,73],
};
// Atlas rectangle, local position, joint, scrub centre.
const soapSpots=[
  [480,370,114,96,162,206,'left',198,232],
  [606,370,96,120,494,196,'right',525,237],
  [714,370,183,117,346,248,'body',395,297],
  [480,500,138,114,258,170,'head',310,210],
  [630,500,174,90,292,34,'head',357,60]
];
let bathFrame=0, bathProg={}, bathStart=0, lastSplash=-10, splashSide=1;
const paddles=[{side:-1},{side:1}];
function startPaddling(){
  bathStart=performance.now()/1000;
  lastSplash=-10;
  for (const paddle of paddles){
    paddle.wet=false;
    paddle.hit=-10;
  }
}
function bathPose(t,level){
  const time=t-bathStart, beat=time*(2.4+.48*level), phase=beat%(Math.PI*4);
  // Two scoops and a rest. A freshly cleaned patch gets a quick happy flap.
  const age=Math.max(0,t-lastSplash), kick=Math.max(0,1-age/.64);
  const stroke=Math.sin(beat)*Math.max(0,Math.min(1,1.45+.95*Math.cos(beat/2)));
  const reach=Math.max(-.56,Math.min(.56,(.31+.05*level)*stroke+.3*kick*Math.sin(age*10)*splashSide));
  const bob=3*Math.sin(beat-1)+5*kick;
  const nod=.035*Math.sin(beat-.65)+.055*kick;
  return {
    left:[287,268,-reach-.035,bob], right:[456,263,-reach+.035,bob],
    body:[362,296,0,bob], head:[363,227,nod,bob+3*Math.cos(beat)],
    blink:age<.21 || (phase>8.4 && phase<9.04), beat, reach
  };
}
function bathSpot(i,pose){
  const [,,,,,,joint,x,y]=soapSpots[i], [cx,cy,a,dy]=pose[joint];
  const c=Math.cos(a),s=Math.sin(a);
  return [cx+(x-cx)*c-(y-cy)*s,cy+dy+(x-cx)*s+(y-cy)*c];
}
function bathPiece([sx,sy,w,h,x,y]){
  bench.drawImage(storyAtlases['puff-bather'].bmp,sx,sy,w,h,x,y,w/1.5,h/1.5);
}
function bathJoint(name,pose,p){
  const [cx,cy,a,dy]=pose[name];
  bench.save();
  bench.translate(cx,cy+dy); bench.rotate(a); bench.translate(-cx,-cy);
  bathPiece(bathParts[name]);
  if (name==='head' && pose.blink){
    bathPiece(bathParts.lidL);bathPiece(bathParts.lidR);
  }
  if (p.stage==='soap') for (let i=0;i<2+p.level;i++){
    const spot=soapSpots[i];
    if (spot[6]!==name || p.spots.includes(i)) continue;
    const prog=bathProg[i]||0;
    bench.globalAlpha=1-prog;
    bathPiece(spot);
  }
  bench.restore();
}
function bathWater(pose,t){
  // A wing dipping into the water starts a ripple and a short spray.
  for(const paddle of paddles){
    const {side}=paddle, x=360+side*184, y=312;
    const dip=-side*pose.reach;
    if (dip>.25 && !paddle.wet){
      paddle.hit=t;
      paddle.wet=true;
    }
    if (dip<.14) paddle.wet=false;
    const age=(t-paddle.hit)/.72;
    if (age>=1 || age<0) continue;
    bench.save();
    bench.globalAlpha=(1-age)*.83;
    bench.strokeStyle='#ecffef';bench.lineWidth=1.6;
    bench.beginPath();bench.ellipse(x,y,18+55*age,4+10*age,0,0,Math.PI*2);bench.stroke();
    for(let j=0;j<6;j++){
      const u=(age-j*.035)*1.5;
      if(u<0 || u>1) continue;
      const size=6+j%3*2;
      bench.drawImage(storyAtlases['puff-bather'].bmp,780,230,24,30,
        x+side*(j-2)*23*u,y-4*u*(1-u)*(35+19*(j%3)),size,size*1.25);
    }
    bench.restore();
  }
}
function drawBathFrame(p,t){
  const {stage,spots,level}=p, count=2+level, pose=bathPose(t,level);
  bench.setTransform(1.5,0,0,1.5,0,0);
  bench.drawImage(storyAtlases['puff-tub-room'].bmp,0,0,720,480);
  bench.save();
  bench.beginPath();bench.moveTo(0,0);bench.lineTo(720,0);bench.lineTo(720,290);
  bench.quadraticCurveTo(360,360+5*Math.sin(pose.beat),0,290);bench.closePath();bench.clip();
  for(const name of ['body','left','right','head']) bathJoint(name,pose,p);
  bench.restore();
  bathWater(pose,t);
  food(puffToys[puffIndex],144+4*Math.sin(t*2),306+3*Math.sin(pose.beat-.6),94,.07*Math.sin(pose.beat));
  disc(630,396,70,'#713f24');disc(630,396,65,'#fff3d5');
  if (stage==='dry'){
    food('puff-towel',630,396,126);
    puffRing(630,396,64);
    return;
  }
  food('puff-'+(stage==='soap'?'soap':'jug'),630,396,126);
  let first=true;
  for(let i=0;i<count;i++){
    if(spots.includes(i)) continue;
    const [x,y]=bathSpot(i,pose), prog=bathProg[i]||0;
    if(stage==='rinse'){
      bench.save();bench.globalAlpha=1-.8*prog;
      food('puff-foam',x,y,137*(1-.35*prog));
      bench.restore();
    }
    if(puffGuide && first) puffRing(x,y,50);
    first=false;
  }
}
function bathLoop(now){
  bathFrame=0;
  if (!recipe.open || S.scene!=='nursery') return;
  const p=currentPuff();
  if (!p || !['soap','rinse','dry'].includes(p.stage)) return;
  drawBathFrame(p,now/1000);
  bathFrame=requestAnimationFrame(bathLoop);
}
function paintBath(p){
  cancelAnimationFrame(bathFrame);
  for (const button of station.querySelectorAll('button')) button.remove();
  if (p.stage==='dry'){
    recipeLabel('Tap the towel',puffNames[puffIndex]);
    recipeButton(630,396,150,150,'Dry with the towel',()=>puffStage('song'));
  } else {
    recipeLabel(p.stage==='soap'?'Rub the mud away':'Rub the bubbles away',p.spots.length+'/'+(2+p.level));
  }
  drawBathFrame(p,performance.now()/1000);
  bathFrame=requestAnimationFrame(bathLoop);
}
function washSpot(i){
  const p=currentPuff();
  if (p.spots.includes(i)) return;
  p.spots.push(i);
  lastSplash=performance.now()/1000; splashSide=i%2?1:-1;
  chime([440+80*p.spots.length,700+80*p.spots.length],.05);
  if (p.spots.length===2+p.level) puffStage(p.stage==='soap'?'rinse':'dry');
  else paintPuff();
}
// Rubbing a spot a few times clears it. A tap helps a little, so anyone can finish.
station.addEventListener('pointerdown',e=>{
  if (S.scene!=='nursery' || !e.isPrimary || !recipe.open) return;
  const p=currentPuff(), stage=p?.stage;
  if (stage!=='soap' && stage!=='rinse') return;
  e.preventDefault();
  station.setPointerCapture(e.pointerId);
  const r=station.getBoundingClientRect();
  const at=ev=>[(ev.clientX-r.left)*720/r.width,(ev.clientY-r.top)*480/r.height];
  let last=at(e);
  function rub(x,y,amount){
    if (p.stage!==stage) return;
    const pose=bathPose(performance.now()/1000,p.level);
    for (let i=0;i<2+p.level;i++){
      if (p.spots.includes(i)) continue;
      const [sx,sy]=bathSpot(i,pose);
      if (d2(sx,sy,x,y)>58) continue;
      bathProg[i]=(bathProg[i]||0)+amount;
      if (bathProg[i]>=1){ delete bathProg[i]; washSpot(i); }
    }
  }
  function sweep(event){
    if (event.pointerId!==e.pointerId) return;
    const [x,y]=at(event);
    rub(x,y,d2(x,y,...last)/170);
    last=[x,y];
  }
  rub(last[0],last[1],.3);
  station.addEventListener('pointermove',sweep);
  station.addEventListener('lostpointercapture',()=>station.removeEventListener('pointermove',sweep),{once:true});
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
    disc(647,410,48,'#c3da89');checkMark(647,410,46,'#51351f');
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
    if (i<note) checkMark(x,45,20,'#51351f'); else puffText(guide || litShell>=0?n+1:'·',x,45,22);
  });
  // A word, not a symbol: a plain wooden tag that says Again.
  bench.fillStyle='#5f3b26';bench.beginPath();bench.roundRect(28,180,114,58,22);bench.fill();
  bench.fillStyle='#ffe6a9';bench.beginPath();bench.roundRect(32,184,106,50,19);bench.fill();
  puffText('Again',85,210,26);
  if (!preview) recipeButton(85,209,124,72,'Again',playPuffTune);
  shellColors.forEach((color,i)=>{
    const x=240+162*i, glow=litShell===i || (litShell<0 && guide && notes[note]===i);
    disc(x,391,62,'#5f3b26');disc(x,389,57,color);
    if (glow) puffRing(x,389,64);
    food('puff-shell',x,375,86);
    puffText(i+1,x,422,25);
    if (!preview) recipeButton(x,391,141,140,'Shell '+(i+1),()=>singNote(i));
  });
}
