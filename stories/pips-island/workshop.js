// The fossil case, the rock in Pip's paws and every turn survive a new morning.
const finds=[
  {art:'ammonite',name:'Spiral shell',line:'shell',x:65,y:119},
  {art:'frond',name:'Fern print',line:'leaf',x:98,y:92},
  {art:'fish-stone',name:'Fish skeleton',line:'fish',x:132,y:127},
];
const caseX=i=>576+i*70;
function inviteDig(next){
  offer('mole.shop.offer','Find fossils',()=>{
    S.home.dig.accepted=true;
    speak(next?'mole.shop.plan':'mole.shop.intro',next);
  });
}
function digStep(){
  const d=S.home.dig;
  if (!d?.held) return d?.display.length===3?'full':'intro';
  return d.held.dust.length?'brush':d.held.turns.some(Boolean)?'bench':'shelf';
}
function workshopHud(){
  const label={intro:'Find a fossil',brush:'Brush the rock',bench:'Workbench',shelf:'Display shelf',full:'Fossils'};
  const step=digStep();
  return [['fossil',label[step],(S.home.dig?.display.length||0)+'/3',step==='full'?'done':'active']];
}
// The nearest rock Pip can work on: the one already in hand, or any not yet on display.
function nearestRock(x,y){
  const d=S.home.dig;
  const left=finds.filter((f,i)=>d?.held?d.held.i===i:!d?.display.includes(i));
  const rock=(left.length?left:finds).reduce((a,b)=>d2(x,y,a.x,a.y)<d2(x,y,b.x,b.y)?a:b);
  return {kind:'rock',i:finds.indexOf(rock),x:rock.x,y:179};
}
function workshopGoal(x,y){
  // Finding a new path to the same station keeps it chosen.
  if (S.digTarget && S.digTarget.x===x && S.digTarget.y===y) return [x,y];
  S.digTarget=null;
  if (y>202) return [x,y];
  let spot;
  if (x<171) spot=nearestRock(x,y);
  else if (x>532){
    const i=Math.max(0,Math.min(2,Math.round((x-576)/70)));
    spot={kind:'case',i,x:caseX(i),y:197};
  } else if (Math.abs(x-390)<104) spot={kind:'bench',x:390,y:197};
  if (!spot) return [x,y];
  S.digTarget=spot;
  return [spot.x,spot.y];
}
function startRock(d,i){
  const level=d.display.length;
  const turns=level===0?[1,0,3,0]:level===1?[2,3,1,2]:[1,0,2,3,2,0,3,1,2];
  d.held={i,dust:Array.from({length:5+level*2},(_,i)=>i),turns};
  renderQuests();
  return openFossil();
}
function updateWorkshop(){
  const p=S.player, d=S.home.dig, step=digStep();
  let spot=S.digTarget;
  if (spot && d2(p.x,p.y,spot.x,spot.y)>20) spot=null;
  // Walking up to the sparkling rocks and stopping starts the dig too. After closing it,
  // Pip steps away before it opens by itself again.
  const byRocks=p.x<171 && p.y<216;
  if (!byRocks) S.atRocks=false;
  else if (!spot && !S.atRocks && !p.target && !p.moving && (step==='intro' || step==='brush')) spot=nearestRock(p.x,p.y);
  if (!spot) return;
  if (byRocks) S.atRocks=true;
  clearGoal();S.digTarget=null;
  if (spot.kind==='rock' && step==='intro' && !d.display.includes(spot.i)){
    if (!d.accepted && !d.display.length) return inviteDig(()=>startRock(d,spot.i));
    return startRock(d,spot.i);
  }
  if ((spot.kind==='bench' && step==='bench') || (spot.kind==='rock' && step==='brush')) return openFossil();
  if (spot.kind==='case'){
    if (step==='shelf'){
      const i=d.held.i;
      d.display.push(i); d.held=null;
      renderQuests();chime([523,659,784,1047],.12);
      return speak(['mole.shop.'+finds[i].line,d.display.length===3 && 'mole.shop.full']);
    }
    if (d.display.includes(spot.i)) return speak('mole.shop.'+finds[spot.i].line);
    if (!d.display.length && step==='intro') return speak('mole.shop.empty');
  }
  speak('mole.shop.'+step);
}
function drawWorkshop(t){
  const d=S.home.dig, step=digStep();
  roomCharacter('digby',451,178,-1,1.35);
  finds.forEach((f,i)=>{
    if (d?.display.includes(i)) paintStorySprite(f.art,caseX(i),129);
    else if (step==='intro' || (step==='brush' && d.held.i===i)) sparkle(f.x,f.y,t+i);
  });
  if (step==='bench') sparkle(384,97,t);
  if (step==='shelf') sparkle(caseX(d.held.i),116,t);
}
function openFossil(){
  dragging=false;
  for (const k in keys) keys[k]=false;
  paintFossil();
  recipe.showModal();
  playConversationVoice('mole.shop.'+(digStep()==='brush'?'brush':'turn'));
}
const dustSpots=[[0,0],[-94,-79],[83,86],[86,-65],[-72,98],[7,-130],[-130,19],[132,5],[15,135]];
function fossilHint(){
  paintFossil(true);
  const step=digStep();
  playConversationVoice('mole.shop.'+(step==='brush'?'brush':step==='shelf'?'shelf':'hint'));
}
function brushRock(i){
  const h=S.home.dig.held;
  if (!h.dust.includes(i)) return;
  h.dust.splice(h.dust.indexOf(i),1);
  chime([392+55*(9-h.dust.length)],.05);
  if (!h.dust.length){
    leaveRecipe();renderQuests();speak('mole.shop.bench');
  } else paintFossil();
}
// Keep pointer capture on the panel as each newly exposed patch replaces its button.
station.addEventListener('pointerdown',e=>{
  if (S.scene!=='workshop' || !e.isPrimary || digStep()!=='brush') return;
  const r=station.getBoundingClientRect();
  const sweep=p=>{
    if (!recipe.open || digStep()!=='brush') return;
    const x=(p.clientX-r.left)*720/r.width-360, y=(p.clientY-r.top)*480/r.height-240;
    const i=S.home.dig.held.dust.find(i=>d2(x,y,...dustSpots[i])<55);
    if (i!==undefined) brushRock(i);
  };
  station.setPointerCapture(e.pointerId);
  station.addEventListener('pointermove',sweep);
  station.addEventListener('lostpointercapture',()=>station.removeEventListener('pointermove',sweep),{once:true});
  sweep(e);
});
function paintFossil(hint=false){
  const h=S.home.dig.held, f=finds[h.i], a=STORY_ART.sprites[f.art], image=storyAtlases.fossils.bmp;
  station.querySelectorAll('button').forEach(b=>b.remove());
  bench.setTransform(1.5,0,0,1.5,0,0);
  const earth=storyTerrain.workshop.can;
  bench.drawImage(earth,90,766,900,600,0,0,720,480);
  bench.fillStyle='rgba(49,24,12,.48)';bench.fillRect(0,0,720,480);
  const step=digStep();
  if (step==='brush'){
    recipeLabel('Brush away the dirt',h.dust.length+' left');
    postPicture(f.art,360,240,423);
    h.dust.forEach((i,j)=>{
      const [dx,dy]=dustSpots[i], x=360+dx,y=240+dy;
      bench.save();
      bench.shadowColor='#351d12';bench.shadowBlur=13;
      bench.beginPath();
      for (let n=0;n<26;n++){
        const angle=n*Math.PI/13, radius=60+7*Math.sin(n*8+i);
        bench.lineTo(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius);
      }
      bench.closePath();bench.fillStyle='#a96636';bench.fill();bench.clip();
      bench.drawImage(earth,400+i*119,800,190,190,x-68,y-68,136,136);
      bench.restore();
      if (hint && !j) {bench.strokeStyle='#ffe684';bench.lineWidth=5;bench.stroke();}
      recipeButton(x,y,87,87,'Brush patch '+(i+1),()=>brushRock(i));
    });
    return;
  }
  if (step==='shelf'){
    recipeLabel(f.name,'✓');
    postPicture(f.art,360,200,356);
    postButton('To the shelf',360,425,209,leaveRecipe);
    return;
  }
  const [sx,sy,w,b]=a.rect, n=Math.sqrt(h.turns.length), side=405/n;
  recipeLabel('Turn the pieces to fit',h.turns.filter(t=>!t).length+'/'+h.turns.length);
  postPicture(f.art,86,235,132);
  h.turns.forEach((turn,i)=>{
    const col=i%n,row=Math.floor(i/n),x=213+(col+.5)*side,y=37+(row+.5)*side;
    bench.save();bench.translate(x,y);
    bench.fillStyle='#463126';bench.fillRect(-side/2,-side/2,side,side);
    bench.rotate(turn*Math.PI/2);
    bench.drawImage(image,sx+w*col/n,sy+b*row/n,w/n,b/n,-side/2,-side/2,side,side);
    bench.strokeStyle=hint && i===h.turns.findIndex(Boolean)?'#ffdf69':turn?'#dcb07a':'#86b879';
    bench.lineWidth=4;bench.strokeRect(-side/2+2,-side/2+2,side-4,side-4);bench.restore();
    if (turn) recipeButton(x,y,side,side,'Turn piece '+(i+1),()=>{
      h.turns[i]=(turn+1)%4;
      chime(h.turns[i]?[392]:[659,880],.08);
      paintFossil();
      if (digStep()==='shelf'){renderQuests();saveNow();playConversationVoice('mole.shop.shelf');}
    });
  });
}
